package com.hantang.web.service;

import com.hantang.web.dao.HomeDao;
import com.hantang.web.dos.home.HomeIndicatorResponse;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class HomeServiceTest {
    @Test
    void homepageMainNumbersUseDefaultChineseScopesAndExposeFunnels() {
        var service = new HomeService(new HomeDao(sql -> List.of(Map.of(
                "collected_count", 8330913L,
                "song_count", 114063L,
                "virtual_song_count", 88554L,
                "chinese_virtual_song_count", 46921L,
                "adm_user_count", 56061,
                "displayable_user_count", 28223,
                "virtual_creator_count", 1333,
                "chinese_creator_count", 804
        ))));

        HomeIndicatorResponse response = service.getHomeIndicator();
        assertEquals(46921, response.getVideoCount());
        assertEquals(804, response.getUserCount());
        assertEquals(30, response.getSingerCount());
        assertEquals(8330913, response.getVideoFunnel().getCollectedCount());
        assertEquals(114063, response.getVideoFunnel().getSongCount());
        assertEquals(88554, response.getVideoFunnel().getVirtualSongCount());
        assertEquals(46921, response.getVideoFunnel().getChineseVirtualSongCount());
        assertEquals(56061, response.getCreatorFunnel().getAdmUserCount());
        assertEquals(28223, response.getCreatorFunnel().getDisplayableUserCount());
        assertEquals(1333, response.getCreatorFunnel().getVirtualCreatorCount());
        assertEquals(804, response.getCreatorFunnel().getChineseCreatorCount());
        assertSame(response, service.getHomeIndicator());
    }
}
