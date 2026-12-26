package com.hantang.web.dao;

import com.hantang.web.dao.foundation.PostgreDao;

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

/**
 * 首页统计只读站点级预汇总行，不在请求路径扫描 processed_videos。
 */
public class HomeDao {
    static final String SITE_STATS_SQL = """
            SELECT collected_count, song_count, virtual_song_count, chinese_virtual_song_count,
                   adm_user_count, displayable_user_count, virtual_creator_count, chinese_creator_count
            FROM hantang_dynamic.adm_uniseek_site_stats
            """;

    private final Function<String, List<Map<String, Object>>> query;

    public HomeDao() {
        this(PostgreDao.getInstance()::queryList);
    }

    public HomeDao(Function<String, List<Map<String, Object>>> query) {
        this.query = Objects.requireNonNull(query);
    }

    /** 当前站点漏斗汇总；表中应恰好一行。 */
    public Map<String, Object> findSiteStats() {
        List<Map<String, Object>> rows = query.apply(SITE_STATS_SQL);
        if (rows.size() != 1) {
            throw new IllegalStateException("UniSeek site stats must contain exactly one row, got " + rows.size());
        }
        return rows.get(0);
    }
}
