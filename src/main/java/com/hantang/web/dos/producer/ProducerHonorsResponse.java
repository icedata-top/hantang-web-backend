package com.hantang.web.dos.producer;

/** First-author honor distribution. known is the donut denominator; missing views stay outside it. */
public record ProducerHonorsResponse(String userId, Scope all, Scope virtualSong, Scope chineseVirtualSong) {
    public record Scope(long known, long missing, long below, long hall, long legend, long myth) {}
}
