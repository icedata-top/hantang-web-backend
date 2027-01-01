package com.hantang.web.service;

import com.alibaba.fastjson2.JSON;
import com.hantang.web.dao.VideoDao;
import com.hantang.web.dos.video.VideoInfoResponse;
import com.hantang.web.dos.video.VideoLatestMetricsResponse;
import com.hantang.web.dos.video.VideoDailyMetricsRequest;
import com.hantang.web.dos.video.VideoDailyMetricsResponse;
import com.hantang.web.dos.video.VideoGateCrossingsResponse;
import com.hantang.web.dos.video.VideoMinuteMetricsResponse;
import com.hantang.web.utils.IsoTimeUtils;

import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public class VideoService {
    public static final List<String> DAILY_METRICS = List.of("view", "like", "coin", "favorite", "share", "reply", "danmaku");
    public static final int MAX_MINUTE_HOURS = 720;
    private static final int MAX_MINUTE_POINTS = 1500;
    private static final ZoneId BEIJING = ZoneId.of("Asia/Shanghai");
    private final VideoDao videoDao;

    public VideoService() {
        this(new VideoDao());
    }

    public VideoService(VideoDao videoDao) {
        this.videoDao = videoDao;
    }

    public Optional<VideoInfoResponse> getInfo(long aid) {
        return videoDao.findInfo(aid).map(row -> {
            Long userId = number(row, "user_id");
            var uploader = userId == null ? null : new VideoInfoResponse.Uploader(
                    userId, text(row, "user_name"), text(row, "user_face"),
                    text(row, "user_sign"), text(row, "official_title"));
            return new VideoInfoResponse(
                    aid, text(row, "bvid"), text(row, "title"), number(row, "pubdate"),
                    text(row, "description"), text(row, "pic"), tags(row),
                    integer(row, "type_id"), integer(row, "tid_v2"), integer(row, "pid_v2"),
                    integer(row, "copyright"), duration(row), uploader);
        });
    }

    public Optional<VideoLatestMetricsResponse> getLatestMetrics(long aid) {
        var daily = videoDao.findLatestMetrics(aid);
        // Minute records collected since the snapshot day are newer than the snapshot itself.
        OffsetDateTime since = daily
                .map(row -> LocalDate.parse(text(row, "record_date")).atStartOfDay(BEIJING).toOffsetDateTime())
                .orElseGet(() -> OffsetDateTime.now(BEIJING).minusHours(MAX_MINUTE_HOURS));
        var minutes = videoDao.findMinuteMetrics(aid, since, 60);
        if (daily.isEmpty() && minutes.isEmpty()) return Optional.empty();
        // Start from the snapshot: many sources report only some metrics, and the rest must stay visible.
        var values = new HashMap<String, Long>();
        daily.ifPresent(row -> DAILY_METRICS.forEach(metric -> values.put(metric, number(row, metric))));
        for (Map<String, Object> row : minutes) {
            for (String metric : DAILY_METRICS) {
                Long value = number(row, metric);
                if (value != null) values.put(metric, value);
            }
        }
        String recordTime = minutes.isEmpty() ? null : IsoTimeUtils.toIsoString(minutes.getLast().get("time"));
        String recordDate = recordTime == null ? text(daily.orElseThrow(), "record_date")
                : Instant.parse(recordTime).atZone(BEIJING).toLocalDate().toString();
        return Optional.of(new VideoLatestMetricsResponse(
                aid, recordDate, values.get("view"), values.get("like"), values.get("coin"), values.get("favorite"),
                values.get("share"), values.get("reply"), values.get("danmaku"), recordTime));
    }

    public VideoMinuteMetricsResponse getMinuteMetrics(long aid, int hours) {
        int bucketSeconds = Math.max(60, Math.ceilDiv(hours * 3600, MAX_MINUTE_POINTS));
        var rows = new ArrayList<VideoMinuteMetricsResponse.Point>();
        for (Map<String, Object> row : videoDao.findMinuteMetrics(aid, OffsetDateTime.now(BEIJING).minusHours(hours), bucketSeconds)) {
            var indicators = new LinkedHashMap<String, Long>();
            for (String metric : DAILY_METRICS) {
                indicators.put(metric, number(row, metric));
            }
            rows.add(new VideoMinuteMetricsResponse.Point(IsoTimeUtils.toIsoString(row.get("time")), indicators));
        }
        return new VideoMinuteMetricsResponse(aid, hours, rows);
    }

    public VideoGateCrossingsResponse getGateCrossings(long aid) {
        var rows = new ArrayList<VideoGateCrossingsResponse.GateCrossingRow>();
        for (Map<String, Object> row : videoDao.findGateCrossings(aid)) {
            rows.add(new VideoGateCrossingsResponse.GateCrossingRow(
                    number(row, "gate_value"), number(row, "previous_view"),
                    number(row, "current_view"), IsoTimeUtils.toIsoString(row.get("crossed_at"))));
        }
        return new VideoGateCrossingsResponse(aid, rows);
    }

    public VideoDailyMetricsResponse getDailyMetrics(VideoDailyMetricsRequest request) {
        Map<LocalDate, Map<String, Object>> byDate = new LinkedHashMap<>();
        for (Map<String, Object> row : videoDao.findDailyMetrics(request)) {
            LocalDate date = LocalDate.parse(text(row, "record_date"));
            if (byDate.putIfAbsent(date, row) != null) {
                throw new IllegalStateException("Duplicate daily snapshots for aid=" + request.aid() + ", date=" + date);
            }
        }
        var rows = new ArrayList<VideoDailyMetricsResponse.DailySnapshot>();
        for (LocalDate date = request.startDate(); !date.isAfter(request.endDate()); date = date.plusDays(1)) {
            Map<String, Object> snapshot = byDate.get(date);
            Map<String, Long> indicators = new LinkedHashMap<>();
            for (String metric : DAILY_METRICS) {
                indicators.put(metric, snapshot == null ? null : number(snapshot, metric));
            }
            rows.add(new VideoDailyMetricsResponse.DailySnapshot(date.toString(), snapshot == null, indicators));
        }
        return new VideoDailyMetricsResponse(request.aid(), request.startDate().toString(), request.endDate().toString(), rows);
    }

    private static List<String> tags(Map<String, Object> row) {
        String arrayJson = text(row, "tag_new_json");
        List<String> values = arrayJson == null
                ? Arrays.asList(Optional.ofNullable(text(row, "tag")).orElse("").split(";"))
                : JSON.parseArray(arrayJson, String.class);
        if (values == null) return List.of();
        return values.stream().filter(value -> value != null && !value.isBlank())
                .map(String::trim).distinct().toList();
    }

    private static Long duration(Map<String, Object> row) {
        String raw = text(row, "duration");
        if (raw == null) return null;
        try {
            long value = Long.parseLong(raw);
            return value < 0 ? null : value;
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String text(Map<String, Object> row, String key) {
        Object value = row.get(key);
        return value == null ? null : value.toString();
    }

    private static Long number(Map<String, Object> row, String key) {
        Object value = row.get(key);
        return value == null ? null : ((Number) value).longValue();
    }

    private static Integer integer(Map<String, Object> row, String key) {
        Long value = number(row, key);
        return value == null ? null : Math.toIntExact(value);
    }
}
