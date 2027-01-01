package com.hantang.web.dos.video;

import java.util.List;
import java.util.Map;

/** Cumulative values over the last {@code hours} hours, oldest first; null metrics are missing, not zero. */
public record VideoMinuteMetricsResponse(long aid, int hours, List<Point> rows) {
    public record Point(String time, Map<String, Long> indicators) {}
}
