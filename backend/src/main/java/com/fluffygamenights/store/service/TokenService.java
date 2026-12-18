package com.fluffygamenights.store.service;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import java.time.Duration;
import java.time.Instant;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Issues and checks the JWT that keeps a user signed in. */
@Service
public class TokenService {
    private final Algorithm algorithm;
    private final JWTVerifier verifier;
    private final Duration life;

    public TokenService(@Value("${fgn.jwt-secret}") String secret, @Value("${fgn.jwt-hours}") long hours) {
        algorithm = Algorithm.HMAC256(secret);
        verifier = JWT.require(algorithm).withIssuer("fgn").build();
        life = Duration.ofHours(hours);
    }

    public String issue(long userId) {
        Instant now = Instant.now();
        return JWT.create().withIssuer("fgn").withSubject(Long.toString(userId)).withIssuedAt(now)
                .withExpiresAt(now.plus(life)).sign(algorithm);
    }

    /** Returns the user id from an Authorization header, or throws a 401. */
    public long userId(String header) {
        if (header == null || !header.startsWith("Bearer ")) throw ApiException.unauthenticated();
        try {
            return Long.parseLong(verifier.verify(header.substring(7)).getSubject());
        } catch (JWTVerificationException | NumberFormatException e) {
            throw ApiException.unauthenticated();
        }
    }
}
