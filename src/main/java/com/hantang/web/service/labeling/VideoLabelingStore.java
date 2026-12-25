package com.hantang.web.service.labeling;

import com.hantang.web.api.LlmClient.AnalysisResponse;
import com.hantang.web.api.LlmClient.VideoInput;
import com.hantang.web.task.VideoTypeAndLanguageAnalysisTask;
import java.io.IOException;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/** Database boundary; no paid requests or automatic schema creation. */
public interface VideoLabelingStore {
    int MAX_RUN_COUNT = 200_000;
    record Request(String mode, int count, int concurrency) {
        public Request {
            if (!("incremental".equals(mode) || "overwrite".equals(mode)) || count < 1 || count > MAX_RUN_COUNT
                    || !VideoTypeAndLanguageAnalysisTask.CONCURRENCY_OPTIONS.contains(concurrency))
                throw new IllegalArgumentException("INVALID_LABELING_OPTIONS");
        }
    }
    record Overview(long total_count, long labeled_count, long unlabeled_count, long manual_count,
                    long virtual_song_count, long chinese_virtual_song_count) {
        public long available(String mode) { return "overwrite".equals(mode) ? total_count - manual_count : unlabeled_count; }
    }
    record Selection(int count, String batchId, String recordDate) { }
    record Context(String mode, String runId, String model, String promptSha256) { }
    record ManualLabels(String is_song, String is_virtual_singer, List<String> languages) {
        public ManualLabels {
            if (is_song == null || !Set.of("是", "否", "不确定").contains(is_song)
                    || is_virtual_singer == null || !Set.of("是", "否", "混合", "不确定").contains(is_virtual_singer)
                    || languages == null || languages.isEmpty()) throw new IllegalArgumentException("INVALID_MANUAL_LABELS");
            var aliases = Set.of("中文", "华语", "国语", "普通话", "粤语", "闽南语", "韩语", "韩国语", "简体中文", "繁体中文");
            var unique = new java.util.HashSet<String>();
            for (var language : languages) {
                if (language == null || !language.matches("[一-鿿]{1,20}") || aliases.contains(language) || !unique.add(language))
                    throw new IllegalArgumentException("INVALID_MANUAL_LABELS");
            }
            if (languages.contains("无语言") && languages.size() != 1) throw new IllegalArgumentException("INVALID_MANUAL_LABELS");
            languages = List.copyOf(languages);
        }
    }
    record CurrentLabel(ManualLabels output, String source, String version) { }
    record ManualVideo(String aid, String bvid, String title, List<String> tag_new, String description, CurrentLabel label) { }
    class LabelChangedException extends SQLException { public LabelChangedException() { super("LABEL_CHANGED"); } }
    Optional<ManualVideo> findManualVideo(long aid) throws SQLException;
    ManualVideo saveManual(long aid, ManualLabels labels, String expectedVersion) throws SQLException;
    interface Lease extends AutoCloseable {
        void verify() throws SQLException;
        @Override void close() throws SQLException;
    }
    Overview overview() throws SQLException;
    Lease acquire() throws SQLException;
    Selection prepare(Request request, Path batches) throws SQLException, IOException, InterruptedException;
    /** Returns committed row count, excluding conflict/manual-protected rows. All rows commit atomically. */
    int save(List<VideoInput> videos, AnalysisResponse response, Context context) throws SQLException;
}
