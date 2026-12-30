-- 首次安装：新建UniSeek账号统计窄表、索引与注释；完整选中执行，不要只执行到字段列表中途。
-- 已有v2表不要执行本文件，改用adm_uniseek_users_migrate_v3.sql。
-- 不修改discovered_users、adm_uniseek_videos、processed_videos或video_content_labels；不写入统计行。
BEGIN;
CREATE TABLE hantang_dynamic.adm_uniseek_users (
    user_id bigint PRIMARY KEY CHECK (user_id > 0),
    candidate_count integer NOT NULL CHECK (candidate_count > 0),
    collected_count integer NOT NULL CHECK (collected_count >= 0),
    labeled_count integer NOT NULL CHECK (labeled_count >= 0),
    decided_count integer NOT NULL CHECK (decided_count >= 0),
    song_count integer NOT NULL CHECK (song_count >= 0),
    virtual_song_count integer NOT NULL CHECK (virtual_song_count >= 0),
    chinese_virtual_song_count integer NOT NULL CHECK (chinese_virtual_song_count >= 0),
    is_virtual_singer_creator boolean GENERATED ALWAYS AS (
        collected_count > 0 AND ((virtual_song_count >= 3 AND virtual_song_count * 20 >= collected_count * 7) OR virtual_song_count >= 20)
    ) STORED NOT NULL,
    is_chinese_virtual_singer_creator boolean GENERATED ALWAYS AS (
        collected_count > 0 AND ((chinese_virtual_song_count >= 3 AND chinese_virtual_song_count * 20 >= collected_count * 7) OR chinese_virtual_song_count >= 20)
    ) STORED NOT NULL,
    record_date date NOT NULL,
    batch_id uuid NOT NULL,
    rule_version smallint NOT NULL DEFAULT 3 CHECK (rule_version = 3),
    label_max_labeled_at timestamptz,
    computed_at timestamptz NOT NULL,
    CONSTRAINT adm_uniseek_users_count_ck CHECK (
        labeled_count <= candidate_count
        AND decided_count <= labeled_count
        AND song_count <= collected_count
        AND virtual_song_count <= song_count
        AND chinese_virtual_song_count <= virtual_song_count
    ),
    CONSTRAINT adm_uniseek_users_chinese_implies_virtual_ck CHECK (
        NOT is_chinese_virtual_singer_creator OR is_virtual_singer_creator
    )
);
CREATE INDEX adm_uniseek_users_virtual_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_virtual_singer_creator;
CREATE INDEX adm_uniseek_users_chinese_creator_idx ON hantang_dynamic.adm_uniseek_users (user_id) WHERE is_chinese_virtual_singer_creator;
COMMENT ON TABLE hantang_dynamic.adm_uniseek_users IS 'UniSeek当前账号统计与创作者标记；每user_id一行，账号范围来自当前ADM上传者；分母为已收录未删除投稿；不保存账号资料';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.user_id IS '上传账号UID；只统计上传者，不按staff展开';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.candidate_count IS '该账号在当前ADM候选集中的投稿数；未删除且来源日收藏>100';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.collected_count IS '该账号作为上传者、本站已收录且未删除的投稿数；创作者比例分母';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.labeled_count IS '候选投稿中已有video_content_labels行的数量';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.decided_count IS '候选投稿中可确定是否虚拟歌手歌曲的数量；不再作为创作者比例分母';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.song_count IS '已收录未删除投稿中is_song为是的数量；未打标和不确定不计入';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.virtual_song_count IS '已收录未删除投稿中is_virtual_singer_song为真的数量；含混合演唱';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.chinese_virtual_song_count IS '已收录未删除投稿中is_chinese_virtual_singer_song为真的数量；多语含汉语也计入';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_virtual_singer_creator IS '生成列：虚拟歌手歌曲>=3且占已收录投稿至少35%，或虚拟歌手歌曲>=20';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.is_chinese_virtual_singer_creator IS '生成列：汉语虚拟歌手歌曲>=3且占已收录投稿至少35%，或汉语虚拟歌手歌曲>=20；为真时虚拟歌手创作者也必为真';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.record_date IS '本批统计所依据的ADM来源日，不是账号资料更新时间';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.batch_id IS '本批统计所依据的ADM发布批次UUID';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.rule_version IS '账号入选规则版本；当前仅v3：目标歌曲>=3且占已收录投稿>=35%，或目标歌曲>=20';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.label_max_labeled_at IS '本批已收录投稿计入标签中的最大labeled_at；均无标签时为NULL';
COMMENT ON COLUMN hantang_dynamic.adm_uniseek_users.computed_at IS '本批账号统计写入时间；同一成功批次各行相同';
COMMIT;
