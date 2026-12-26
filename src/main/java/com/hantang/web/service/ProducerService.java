package com.hantang.web.service;

import com.hantang.web.dao.ProducerDao;
import com.hantang.web.dos.producer.ProducerHonorsResponse;
import com.hantang.web.dos.producer.ProducerInfoResponse;
import com.hantang.web.dos.producer.ProducerHistoryResponse;
import com.hantang.web.dos.producer.ProducerListRequest;
import com.hantang.web.dos.producer.ProducerListResponse;
import com.hantang.web.dos.producer.ProducerVideosRequest;
import com.hantang.web.dos.producer.ProducerVideosResponse;

import java.util.Map;
import java.util.Optional;

public class ProducerService {
    private final ProducerDao producerDao;

    public ProducerService() { this(new ProducerDao()); }
    public ProducerService(ProducerDao producerDao) { this.producerDao = producerDao; }

    public Optional<ProducerInfoResponse> getInfo(long userId) {
        return producerDao.findInfo(userId).map(row -> new ProducerInfoResponse(
                text(row, "user_id"), text(row, "user_name"), text(row, "face"), text(row, "sign"),
                number(row, "fans"), integer(row, "level"), integer(row, "official_role"),
                text(row, "official_title"), text(row, "last_updated"),
                number(row, "collected_count"), number(row, "song_count"),
                number(row, "virtual_song_count"), number(row, "chinese_virtual_song_count")));
    }

    public ProducerHonorsResponse getHonors(long userId) {
        var row = producerDao.findHonors(userId);
        return new ProducerHonorsResponse(Long.toString(userId),
                scope(row, "all"), scope(row, "virtual"), scope(row, "chinese"));
    }

    public ProducerHistoryResponse getHistory(long userId) {
        var rows = producerDao.findHistory(userId).stream().map(row -> new ProducerHistoryResponse.Snapshot(
                text(row, "recorded_at"), text(row, "user_name"), text(row, "face"), text(row, "sign"),
                number(row, "fans"), integer(row, "level"), integer(row, "official_role"),
                text(row, "official_title"))).toList();
        return new ProducerHistoryResponse(Long.toString(userId), rows);
    }

    public ProducerVideosResponse getVideos(ProducerVideosRequest request) {
        var page = producerDao.findVideos(request);
        var rows = page.rows().stream().map(row -> new ProducerVideosResponse.Video(
                text(row, "aid"), text(row, "bvid"), text(row, "title"), number(row, "pubdate"),
                text(row, "pic"), text(row, "user_id"), number(row, "view"), text(row, "record_date"),
                text(row, "is_song"))).toList();
        return new ProducerVideosResponse(Long.toString(request.userId()), request.sortBy(), request.order(),
                request.role(), request.page(), request.pageSize(), page.total(), rows);
    }

    public ProducerListResponse getList(ProducerListRequest request) {
        var page = producerDao.findList(request);
        var rows = page.rows().stream().map(row -> new ProducerListResponse.Producer(
                text(row, "user_id"), text(row, "user_name"), text(row, "face"), text(row, "sign"),
                number(row, "fans"), number(row, "videos_filtered"), number(row, "song_count"),
                number(row, "virtual_song_count"), number(row, "chinese_virtual_song_count"),
                integer(row, "level"), integer(row, "official_role"), text(row, "official_title"),
                text(row, "last_updated"))).toList();
        return new ProducerListResponse(request.page(), request.pageSize(), page.total(), rows);
    }

    private static String text(Map<String, Object> row, String key) {
        return row.get(key) == null ? null : row.get(key).toString();
    }
    private static Long number(Map<String, Object> row, String key) {
        return row.get(key) instanceof Number value ? value.longValue() : null;
    }
    private static ProducerHonorsResponse.Scope scope(Map<String, Object> row, String prefix) {
        return new ProducerHonorsResponse.Scope(
                requiredCount(row, prefix + "_known"), requiredCount(row, prefix + "_missing"),
                requiredCount(row, prefix + "_below"), requiredCount(row, prefix + "_hall"),
                requiredCount(row, prefix + "_legend"), requiredCount(row, prefix + "_myth"));
    }

    private static long requiredCount(Map<String, Object> row, String key) {
        Long value = number(row, key);
        if (value == null || value < 0) throw new IllegalStateException("Missing honor count: " + key);
        return value;
    }

    private static Integer integer(Map<String, Object> row, String key) {
        Long value = number(row, key);
        return value == null ? null : Math.toIntExact(value);
    }
}
