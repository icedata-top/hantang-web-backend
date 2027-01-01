package com.hantang.web.dos.video;

/**
 * Newest cumulative values; null metrics are missing, not zero.
 * {@code recordTime} is set when they come from minute records rather than the daily snapshot.
 */
public record VideoLatestMetricsResponse(
        long aid, String recordDate, Long view, Long like, Long coin, Long favorite,
        Long share, Long reply, Long danmaku, String recordTime
) {}
