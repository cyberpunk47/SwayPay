package com.backend.payment.util;

import org.springframework.stereotype.Component;

import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.Keys;

import java.util.Date;

import javax.crypto.SecretKey;

import org.springframework.beans.factory.annotation.Value;

@Component
public class JwtUtils {
    @Value("${app.jwt.secret}")
    private String secret;

    @Value("${app.jwt.expiration}")
    private Long expiration;

    // StringKey is a predefined interface for JWT key's and its
    // implementation is provided by jjwt-impl dependency
    private SecretKey getSecretKey() {
        // decodes the base64 encoded secret key into byte array
        byte[] keyBytes = io.jsonwebtoken.io.Decoders.BASE64.decode(secret);
        // returns a key
        return Keys.hmacShaKeyFor(keyBytes);
    }

    // Function for generting JWT token
    public String generateJwtToken(String email){

        return Jwts.builder()
                .subject(email)
                .issuedAt(new Date())
                .expiration(new Date((new Date()).getTime() + expiration * 1000))
                .signWith(getSecretKey(), Jwts.SIG.HS256) // Modern 0.12.x signature specification
                .compact();
    }    

    public String getEmailFromToken(String token){
        return Jwts.parser()
                    .verifyWith(getSecretKey())
                    .build()
                    .parseSignedClaims(token).getPayload().getSubject();
    }
    public boolean validateJwtToken(String authToken){
        try {
            Jwts.parser().verifyWith(getSecretKey()).build().parseSignedClaims(authToken);
            return true;
        } catch (MalformedJwtException | ExpiredJwtException | UnsupportedJwtException | IllegalArgumentException e) {
            System.out.println(e.getMessage());
            return false;
        }
    }


}
