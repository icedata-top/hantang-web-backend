package com.hantang.web.dao;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;

class HomeDaoTest {
    @Test
    void readsOnlyThePrecomputedSiteStatsRow() {
        var seenSql = new AtomicReference<String>();
        var dao = new HomeDao(sql -> {
            seenSql.set(sql);
            return List.of(Map.of(
                    "collected_count", 10L,
                    "song_count", 4L,
                    "virtual_song_count", 3L,
                    "chinese_virtual_song_count", 2L,
                    "adm_user_count", 8,
                    "displayable_user_count", 6,
                    "virtual_creator_count", 3,
                    "chinese_creator_count", 2
            ));
        });

        Map<String, Object> row = dao.findSiteStats();
        assertEquals(2L, ((Number) row.get("chinese_virtual_song_count")).longValue());
        assertTrue(seenSql.get().contains("hantang_dynamic.adm_uniseek_site_stats"));
        assertFalse(seenSql.get().contains("processed_videos"));
        assertFalse(seenSql.get().contains("discovered_users"));
        assertFalse(seenSql.get().toLowerCase().contains("count("));
        assertFalse(seenSql.get().toLowerCase().contains("reltuples"));
    }

    @Test
    void rejectsMissingOrDuplicateSiteStatsRows() {
        assertThrows(IllegalStateException.class, () -> new HomeDao(sql -> List.of()).findSiteStats());
        assertThrows(IllegalStateException.class, () -> new HomeDao(sql -> List.of(Map.of(), Map.of())).findSiteStats());
    }
}
