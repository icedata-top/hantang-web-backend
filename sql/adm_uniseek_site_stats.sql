-- UniSeek 首页站点级漏斗汇总：只保留当前一行，随账号统计刷新重算。
-- 首页请求只读本表，不在请求路径扫描 processed_videos。
-- 直接执行请用无空行的 adm_uniseek_site_stats_install.sql。

CREATE TABLE hantang_dynamic.adm_uniseek_site_stats (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    collected_count bigint NOT NULL CHECK (collected_count >= 0),
    song_count bigint NOT NULL CHECK (song_count >= 0),
    virtual_song_count bigint NOT NULL CHECK (virtual_song_count >= 0),
    chinese_virtual_song_count bigint NOT NULL CHECK (chinese_virtual_song_count >= 0),
    adm_user_count integer NOT NULL CHECK (adm_user_count >= 0),
    displayable_user_count integer NOT NULL CHECK (displayable_user_count >= 0),
    virtual_creator_count integer NOT NULL CHECK (virtual_creator_count >= 0),
    chinese_creator_count integer NOT NULL CHECK (chinese_creator_count >= 0),
    record_date date NOT NULL,
    batch_id uuid NOT NULL,
    computed_at timestamptz NOT NULL,
    CONSTRAINT adm_uniseek_site_stats_video_funnel_ck CHECK (
        song_count <= collected_count
        AND virtual_song_count <= song_count
        AND chinese_virtual_song_count <= virtual_song_count
    ),
    CONSTRAINT adm_uniseek_site_stats_creator_funnel_ck CHECK (
        displayable_user_count <= adm_user_count
        AND virtual_creator_count <= displayable_user_count
        AND chinese_creator_count <= virtual_creator_count
    )
);

COMMENT ON TABLE hantang_dynamic.adm_uniseek_site_stats IS 'UniSeek首页站点级漏斗汇总；只保留当前一行；由账号统计刷新写入';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.collected_count IS '本站已收录且未删除的投稿数';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.song_count IS '已收录未删除投稿中is_song为是的数量';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.virtual_song_count IS '已收录未删除投稿中虚拟歌手歌曲数，含混合演唱';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.chinese_virtual_song_count IS '已收录未删除投稿中虚拟歌手中文曲数；首页歌曲主数字';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.adm_user_count IS '当前ADM上传账号数';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.displayable_user_count IS '当前ADM上传账号中头像可用的数量';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.virtual_creator_count IS '可展示的虚拟歌手创作者数';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_site_stats.chinese_creator_count IS '可展示的虚拟歌手中文创作者数；首页创作者主数字';
