-- 按当前ADM上传账号、已收录投稿和已提交内容标签，整表重算账号统计。
-- 调用者权限执行，无SECURITY DEFINER。过程不自行COMMIT。
-- 两个标记是生成列，刷新只写入计数和批次字段。

CREATE OR REPLACE PROCEDURE hantang_dynamic.adm_refresh_uniseek_users()
LANGUAGE plpgsql
SET search_path = pg_catalog, hantang_dynamic, pg_temp
AS $proc$
DECLARE
    v_record_date date;
    v_batch_id uuid;
    v_batch_count integer;
    v_video_rows bigint;
    v_result_rows bigint;
    v_computed_at timestamptz;
BEGIN
    -- 与视频搜索集刷新的(18291,2)区分；事务结束后自动释放。
    IF NOT pg_try_advisory_xact_lock(18291, 3) THEN
        RAISE EXCEPTION 'Another UniSeek user refresh is running';
    END IF;

    SELECT count(*) INTO v_video_rows
    FROM hantang_dynamic.adm_uniseek_videos;
    IF v_video_rows = 0 THEN
        RAISE EXCEPTION 'adm_uniseek_videos is empty; previous user stats retained';
    END IF;

    SELECT count(*) INTO v_batch_count
    FROM (
        SELECT record_date, batch_id
        FROM hantang_dynamic.adm_uniseek_videos
        GROUP BY record_date, batch_id
    ) batches;
    IF v_batch_count <> 1 THEN
        RAISE EXCEPTION 'adm_uniseek_videos must contain exactly one record_date/batch_id, got %', v_batch_count;
    END IF;

    SELECT record_date, batch_id
    INTO v_record_date, v_batch_id
    FROM hantang_dynamic.adm_uniseek_videos
    LIMIT 1;

    -- LIKE默认不复制生成表达式；必须INCLUDING GENERATED，否则标记列会变成普通NOT NULL列并在插入时得到NULL。
    CREATE TEMP TABLE adm_uniseek_users_stage (
        LIKE hantang_dynamic.adm_uniseek_users INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING GENERATED
    ) ON COMMIT DROP;
    ALTER TABLE pg_temp.adm_uniseek_users_stage ADD PRIMARY KEY (user_id);

    v_computed_at := clock_timestamp();
    INSERT INTO pg_temp.adm_uniseek_users_stage (
        user_id, candidate_count, collected_count, labeled_count, decided_count,
        virtual_song_count, chinese_virtual_song_count,
        record_date, batch_id, rule_version, label_max_labeled_at, computed_at
    )
    WITH adm AS (
        SELECT v.user_id,
               count(*)::integer AS candidate_count,
               count(l.aid)::integer AS labeled_count,
               count(*) FILTER (
                   WHERE l.is_song = '否'
                      OR (l.is_song = '是' AND l.is_virtual_singer IN ('是', '否', '混合'))
               )::integer AS decided_count
        FROM hantang_dynamic.adm_uniseek_videos AS v
        LEFT JOIN hantang_dynamic.video_content_labels AS l ON l.aid = v.aid
        WHERE v.user_id > 0
        GROUP BY v.user_id
    ), collected AS (
        SELECT p.user_id,
               count(*)::integer AS collected_count,
               count(*) FILTER (WHERE l.is_virtual_singer_song)::integer AS virtual_song_count,
               count(*) FILTER (WHERE l.is_chinese_virtual_singer_song)::integer AS chinese_virtual_song_count,
               max(l.labeled_at) AS label_max_labeled_at
        FROM hantang_dynamic.processed_videos AS p
        INNER JOIN adm ON adm.user_id = p.user_id
        LEFT JOIN hantang_dynamic.video_content_labels AS l ON l.aid = p.aid
        WHERE COALESCE(p.is_deleted, false) = false
        GROUP BY p.user_id
    )
    SELECT adm.user_id,
           adm.candidate_count,
           COALESCE(collected.collected_count, 0),
           adm.labeled_count,
           adm.decided_count,
           COALESCE(collected.virtual_song_count, 0),
           COALESCE(collected.chinese_virtual_song_count, 0),
           v_record_date,
           v_batch_id,
           2,
           collected.label_max_labeled_at,
           v_computed_at
    FROM adm
    LEFT JOIN collected ON collected.user_id = adm.user_id;

    GET DIAGNOSTICS v_result_rows = ROW_COUNT;
    IF v_result_rows < 1 THEN
        RAISE EXCEPTION 'No upload accounts with user_id > 0; previous user stats retained';
    END IF;

    LOCK TABLE hantang_dynamic.adm_uniseek_users IN SHARE ROW EXCLUSIVE MODE;
    DELETE FROM hantang_dynamic.adm_uniseek_users;
    INSERT INTO hantang_dynamic.adm_uniseek_users (
        user_id, candidate_count, collected_count, labeled_count, decided_count,
        virtual_song_count, chinese_virtual_song_count,
        record_date, batch_id, rule_version, label_max_labeled_at, computed_at
    )
    SELECT user_id, candidate_count, collected_count, labeled_count, decided_count,
           virtual_song_count, chinese_virtual_song_count,
           record_date, batch_id, rule_version, label_max_labeled_at, computed_at
    FROM pg_temp.adm_uniseek_users_stage;

    ANALYZE hantang_dynamic.adm_uniseek_users;
    DROP TABLE pg_temp.adm_uniseek_users_stage;
    RAISE NOTICE 'UniSeek users refreshed date %, batch %, rows %', v_record_date, v_batch_id, v_result_rows;
END;
$proc$;

COMMENT ON PROCEDURE hantang_dynamic.adm_refresh_uniseek_users() IS '按当前ADM上传账号、已收录投稿和内容标签整表重算adm_uniseek_users；失败保留上一批';
