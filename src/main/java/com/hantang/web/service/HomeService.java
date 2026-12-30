package com.hantang.web.service;

import com.hantang.web.dao.CacheDao;
import com.hantang.web.dao.HomeDao;
import com.hantang.web.dos.home.HomeIndicatorResponse;

import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.Map;

public class HomeService {
    private static final int SINGER_COUNT_FIXED = 30;
    /** 首页「运营跨度」统计用固定起始日 */
    private static final LocalDate SPAN_START_DATE = LocalDate.of(2024, 10, 7);

    private static final String HOME_INDICATOR_CACHE_KEY = "home:indicator";
    private static final int HOME_INDICATOR_CACHE_SECONDS = 3600;

    private final HomeDao homeDao;
    private final CacheDao<HomeIndicatorResponse> homeIndicatorCache;

    public HomeService() {
        this(new HomeDao());
    }

    public HomeService(HomeDao homeDao) {
        this.homeDao = homeDao;
        this.homeIndicatorCache = new CacheDao<>();
    }

    /**
     * 首页指标：默认口径的虚拟歌手中文曲数、固定歌姬数、可展示的虚拟歌手中文创作者数、
     * 自固定起始日（{@link #SPAN_START_DATE}）起至今天数，以及两侧漏斗。
     * 结果缓存 1 小时。
     */
    public HomeIndicatorResponse getHomeIndicator() {
        HomeIndicatorResponse cached = homeIndicatorCache.get(HOME_INDICATOR_CACHE_KEY);
        if (cached != null) {
            return cached;
        }
        HomeIndicatorResponse fresh = loadHomeIndicatorUncached();
        homeIndicatorCache.set(HOME_INDICATOR_CACHE_KEY, fresh, HOME_INDICATOR_CACHE_SECONDS);
        return fresh;
    }

    private HomeIndicatorResponse loadHomeIndicatorUncached() {
        Map<String, Object> stats = homeDao.findSiteStats();
        int chineseVirtualSongCount = toIntBounded(asLong(stats, "chinese_virtual_song_count"));
        int chineseCreatorCount = toIntBounded(asLong(stats, "chinese_creator_count"));

        LocalDate today = LocalDate.now(ZoneId.systemDefault());
        long spanDays = ChronoUnit.DAYS.between(SPAN_START_DATE, today);
        if (spanDays < 0) {
            spanDays = 0;
        }

        return new HomeIndicatorResponse(
                chineseVirtualSongCount,
                SINGER_COUNT_FIXED,
                chineseCreatorCount,
                toIntBounded(spanDays),
                new HomeIndicatorResponse.VideoFunnel(
                        toIntBounded(asLong(stats, "collected_count")),
                        toIntBounded(asLong(stats, "song_count")),
                        toIntBounded(asLong(stats, "virtual_song_count")),
                        chineseVirtualSongCount
                ),
                new HomeIndicatorResponse.CreatorFunnel(
                        toIntBounded(asLong(stats, "adm_user_count")),
                        toIntBounded(asLong(stats, "displayable_user_count")),
                        toIntBounded(asLong(stats, "virtual_creator_count")),
                        chineseCreatorCount
                )
        );
    }

    private static long asLong(Map<String, Object> row, String key) {
        Object value = row.get(key);
        if (value == null) {
            value = row.get(key.toUpperCase());
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        throw new IllegalStateException("Missing numeric site stat: " + key);
    }

    private static int toIntBounded(long value) {
        if (value > Integer.MAX_VALUE) {
            return Integer.MAX_VALUE;
        }
        if (value < Integer.MIN_VALUE) {
            return Integer.MIN_VALUE;
        }
        return (int) value;
    }
}
