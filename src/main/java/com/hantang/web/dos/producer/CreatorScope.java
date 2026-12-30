package com.hantang.web.dos.producer;

import com.hantang.web.dos.uniseek.UniSeekRequest;

import java.util.Set;

/** Account eligibility derived from adm_uniseek_users. Not the video content scope. */
public final class CreatorScope {
    public static final String ALL = "all";
    public static final String VIRTUAL = "virtual_creator";
    public static final String CHINESE = "chinese_virtual_creator";

    private CreatorScope() {}

    public static String validate(String scope) {
        if (scope == null) return CHINESE;
        if (!Set.of(ALL, VIRTUAL, CHINESE).contains(scope)) throw new IllegalArgumentException("Invalid creatorScope");
        return scope;
    }

    public static String fromContentScope(String contentScope) {
        return switch (UniSeekRequest.validateContentScope(contentScope)) {
            case "all" -> ALL;
            case "virtual_song" -> VIRTUAL;
            default -> CHINESE;
        };
    }

    /** Whitelisted boolean expression. alias is a fixed SQL identifier, never request text. */
    public static String predicate(String scope, String alias) {
        return switch (validate(scope)) {
            case ALL -> "true";
            case VIRTUAL -> alias + ".is_virtual_singer_creator";
            default -> alias + ".is_chinese_virtual_singer_creator";
        };
    }
}
