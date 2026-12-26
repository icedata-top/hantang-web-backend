package com.hantang.web.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.hantang.web.dao.ProducerDao;
import com.hantang.web.dos.producer.ProducerVideosRequest;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ProducerServiceTest {
    @Test
    void defaultsAndLargePageOffsetsAreValidated() {
        var request = ProducerVideosRequest.from(396194, null, null, null, null, null);
        assertEquals(new ProducerVideosRequest(396194, "pubdate", "desc", "uploader", 1, 20), request);
        assertEquals(214748364600L, new ProducerVideosRequest(1, "view", "asc", "staff", Integer.MAX_VALUE, 100).offset());
        for (String page : List.of("0", "-1", "1.5", "", "2147483648", "1 OR 1=1")) {
            assertThrows(IllegalArgumentException.class, () -> ProducerVideosRequest.from(1, null, null, null, page, null));
        }
        for (String size : List.of("0", "101", "-1", "foo")) {
            assertThrows(IllegalArgumentException.class, () -> ProducerVideosRequest.from(1, null, null, null, null, size));
        }
        assertThrows(IllegalArgumentException.class, () -> new ProducerVideosRequest(1, "view; DROP TABLE x", "desc", "uploader", 1, 20));
        assertThrows(IllegalArgumentException.class, () -> new ProducerVideosRequest(1, "view", "DESC", "uploader", 1, 20));
        assertThrows(IllegalArgumentException.class, () -> new ProducerVideosRequest(1, "view", "asc", "all", 1, 20));
    }

    @Test
    void accountResponseOnlyContainsPublicFieldsAndPreservesMissingValues() throws Exception {
        var row = new HashMap<String, Object>();
        row.put("user_id", Long.MAX_VALUE);
        row.put("user_name", "COPY");
        row.put("fans", 0);
        row.put("official_role", 0);
        row.put("notes", "internal metadata");
        var service = new ProducerService(new ProducerDao((sql, params) -> {
            assertEquals(List.of(Long.MAX_VALUE), params);
            assertFalse(sql.contains("SELECT *"));
            return List.of(row);
        }));
        var info = service.getInfo(Long.MAX_VALUE).orElseThrow();
        assertEquals(Long.toString(Long.MAX_VALUE), info.userId());
        assertEquals(0L, info.fans());
        assertNull(info.sign());
        assertNull(info.collectedCount());
        assertNull(info.songCount());
        var json = new ObjectMapper().readTree(new ObjectMapper().writeValueAsString(info));
        assertTrue(json.get("userId").isTextual());
        assertFalse(json.has("notes"));
        assertFalse(json.has("isFollowing"));
    }

    @Test
    void unknownAndDuplicateAccountsAreDistinct() {
        assertTrue(new ProducerService(new ProducerDao((sql, params) -> List.of())).getInfo(1).isEmpty());
        var dao = new ProducerDao((sql, params) -> List.of(Map.of("user_id", 1), Map.of("user_id", 1)));
        assertThrows(IllegalStateException.class, () -> dao.findInfo(1));
    }

    @Test
    void honorsUseFirstAuthorScopesAndKeepMissingViewsOutsideTheDenominator() {
        var row = new HashMap<String, Object>();
        for (String prefix : List.of("all", "virtual", "chinese")) {
            row.put(prefix + "_known", 5L);
            row.put(prefix + "_missing", 2L);
            row.put(prefix + "_below", 2L);
            row.put(prefix + "_hall", 1L);
            row.put(prefix + "_legend", 1L);
            row.put(prefix + "_myth", 1L);
        }
        var honors = new ProducerService(new ProducerDao((sql, params) -> {
            assertEquals(List.of(396194L), params);
            assertTrue(sql.contains("p.user_id = ?"));
            assertTrue(sql.contains("COALESCE(p.is_deleted, false) = false"));
            assertTrue(sql.contains("m.view >= 10000000"));
            assertTrue(sql.contains("m.view >= 1000000"));
            assertTrue(sql.contains("m.view >= 100000"));
            assertFalse(sql.contains("staff"));
            return List.of(row);
        })).getHonors(396194L);
        assertEquals("396194", honors.userId());
        assertEquals(5L, honors.all().known());
        assertEquals(2L, honors.all().missing());
        assertEquals(1L, honors.chineseVirtualSong().myth());
    }

    @Test
    void historyPreservesMicrosecondsNullZeroAndPublicProfileFields() throws Exception {
        var row = new HashMap<String, Object>();
        row.put("recorded_at", "2026-02-15T07:52:16.116676Z");
        row.put("user_name", "COPY");
        row.put("fans", 0);
        row.put("sign", "");
        row.put("official_role", -1);
        row.put("followed_by", "private data");
        var history = new ProducerService(new ProducerDao((sql, params) -> {
            assertEquals(List.of(Long.MAX_VALUE), params);
            return List.of(row);
        })).getHistory(Long.MAX_VALUE);
        assertEquals(Long.toString(Long.MAX_VALUE), history.userId());
        var snapshot = history.rows().getFirst();
        assertEquals("2026-02-15T07:52:16.116676Z", snapshot.recordedAt());
        assertEquals(0L, snapshot.fans());
        assertEquals("", snapshot.sign());
        assertNull(snapshot.level());
        assertEquals(-1, snapshot.officialRole());
        var json = new ObjectMapper().readTree(new ObjectMapper().writeValueAsString(history));
        assertTrue(json.get("userId").isTextual());
        assertTrue(json.get("rows").get(0).get("level").isNull());
        assertFalse(json.get("rows").get(0).has("followed_by"));
        assertTrue(new ProducerService(new ProducerDao((sql, params) -> List.of())).getHistory(1).rows().isEmpty());
    }

    @Test
    void bothRolesAndAllSortOptionsUseBoundIdsAndStablePagination() {
        for (String role : List.of("uploader", "staff")) {
            for (String sort : List.of("view", "pubdate")) {
                for (String order : List.of("asc", "desc")) {
                    var request = new ProducerVideosRequest(396194, sort, order, role, 3, 10);
                    var dao = new ProducerDao((sql, params) -> {
                        assertEquals(List.of(396194L, 10, 20L), params);
                        assertTrue(sql.contains(role.equals("staff") ? "p.staff @> ARRAY[?]::bigint[]" : "p.user_id = ?"));
                        assertTrue(sql.contains("ORDER BY " + sort + " " + order.toUpperCase() + " NULLS LAST, p.aid ASC"));
                        assertFalse(sql.contains("video_static"));
                        assertTrue(sql.contains("video_content_labels"));
                        assertTrue(sql.contains("song_label.is_song"));
                        return List.of(pageRow());
                    });
                    var page = new ProducerService(dao).getVideos(request);
                    assertEquals(21, page.total());
                    assertEquals(3, page.page());
                    assertEquals("114714449413822", page.rows().getFirst().aid());
                    assertNull(page.rows().getFirst().view());
                    assertNull(page.rows().getFirst().isSong());
                }
            }
        }
    }

    @Test
    void outOfRangePagesKeepTotalAndReturnAnEmptyList() {
        var service = new ProducerService(new ProducerDao((sql, params) -> List.of(Map.of("total", 21L, "unique_total", 21L))));
        var page = service.getVideos(new ProducerVideosRequest(1, "view", "desc", "staff", 99, 20));
        assertEquals(21L, page.total());
        assertTrue(page.rows().isEmpty());
    }

    @Test
    void duplicateVideoOrLatestSnapshotFailsInsteadOfChoosingArbitraryData() {
        var duplicateMetadata = pageRow();
        duplicateMetadata.put("unique_total", 20L);
        assertThrows(IllegalStateException.class, () -> new ProducerDao((sql, params) -> List.of(duplicateMetadata))
                .findVideos(new ProducerVideosRequest(1, "view", "desc", "uploader", 1, 20)));
        var duplicateSnapshot = pageRow();
        duplicateSnapshot.put("snapshot_count", 2L);
        assertThrows(IllegalStateException.class, () -> new ProducerDao((sql, params) -> List.of(duplicateSnapshot))
                .findVideos(new ProducerVideosRequest(1, "view", "desc", "uploader", 1, 20)));
    }

    private static HashMap<String, Object> pageRow() {
        var row = new HashMap<String, Object>();
        row.put("total", 21L);
        row.put("unique_total", 21L);
        row.put("aid", 114714449413822L);
        row.put("user_id", 396194L);
        row.put("pubdate", 1472134541L);
        row.put("snapshot_count", 1L);
        row.put("is_song", null);
        return row;
    }
}
