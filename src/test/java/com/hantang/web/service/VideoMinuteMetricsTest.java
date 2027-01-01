package com.hantang.web.service;

import com.hantang.web.dao.VideoDao;
import org.junit.jupiter.api.Test;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class VideoMinuteMetricsTest {
    @Test
    void latestOverlaysEachMetricsNewestKnownMinuteValueOnTheSnapshot() {
        var service = new VideoService(new VideoDao((sql, params) -> {
            if (sql.contains("video_daily")) {
                return List.of(Map.of("record_date", "2027-01-02", "view", 100L, "like", 3L, "coin", 5L));
            }
            assertEquals(OffsetDateTime.parse("2027-01-02T00:00+08:00"), params.get(1));
            var partial = new HashMap<String, Object>();
            partial.put("time", Timestamp.from(Instant.parse("2027-01-01T18:00:00Z")));
            partial.put("view", 130);
            return List.of(Map.of("time", Timestamp.from(Instant.parse("2027-01-01T17:00:00Z")), "view", 120, "like", 7), partial);
        }));

        var latest = service.getLatestMetrics(1).orElseThrow();

        assertEquals(130L, latest.view());
        assertEquals(7L, latest.like());
        assertEquals(5L, latest.coin());
        assertNull(latest.share());
        assertEquals("2027-01-01T18:00:00Z", latest.recordTime());
        assertEquals("2027-01-02", latest.recordDate());
    }

    @Test
    void latestFallsBackToTheDailySnapshotWithoutNewerMinutes() {
        var service = new VideoService(new VideoDao((sql, params) ->
                sql.contains("video_daily") ? List.of(Map.of("record_date", "2027-01-02", "view", 100L)) : List.of()));

        var latest = service.getLatestMetrics(1).orElseThrow();

        assertEquals(100L, latest.view());
        assertNull(latest.recordTime());
    }
}
