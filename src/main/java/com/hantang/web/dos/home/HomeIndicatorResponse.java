package com.hantang.web.dos.home;

import lombok.Data;

@Data
public class HomeIndicatorResponse {
    private Integer videoCount;
    private Integer singerCount;
    private Integer userCount;
    private Integer spanDays;
    private VideoFunnel videoFunnel;
    private CreatorFunnel creatorFunnel;

    public HomeIndicatorResponse(
            Integer videoCount,
            Integer singerCount,
            Integer userCount,
            Integer spanDays,
            VideoFunnel videoFunnel,
            CreatorFunnel creatorFunnel
    ) {
        this.videoCount = videoCount;
        this.singerCount = singerCount;
        this.userCount = userCount;
        this.spanDays = spanDays;
        this.videoFunnel = videoFunnel;
        this.creatorFunnel = creatorFunnel;
    }

    @Data
    public static class VideoFunnel {
        private Integer collectedCount;
        private Integer songCount;
        private Integer virtualSongCount;
        private Integer chineseVirtualSongCount;

        public VideoFunnel(
                Integer collectedCount,
                Integer songCount,
                Integer virtualSongCount,
                Integer chineseVirtualSongCount
        ) {
            this.collectedCount = collectedCount;
            this.songCount = songCount;
            this.virtualSongCount = virtualSongCount;
            this.chineseVirtualSongCount = chineseVirtualSongCount;
        }
    }

    @Data
    public static class CreatorFunnel {
        private Integer admUserCount;
        private Integer displayableUserCount;
        private Integer virtualCreatorCount;
        private Integer chineseCreatorCount;

        public CreatorFunnel(
                Integer admUserCount,
                Integer displayableUserCount,
                Integer virtualCreatorCount,
                Integer chineseCreatorCount
        ) {
            this.admUserCount = admUserCount;
            this.displayableUserCount = displayableUserCount;
            this.virtualCreatorCount = virtualCreatorCount;
            this.chineseCreatorCount = chineseCreatorCount;
        }
    }
}
