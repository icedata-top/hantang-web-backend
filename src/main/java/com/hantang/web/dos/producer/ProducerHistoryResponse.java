package com.hantang.web.dos.producer;

import java.util.List;

public record ProducerHistoryResponse(String userId, List<Snapshot> rows) {
    public record Snapshot(String recordedAt, String name, String face, String sign, Long fans,
                           Integer level, Integer officialRole, String officialTitle) {}
}
