package com.fluffygamenights.store.web;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Injects the signed-in user into a controller method. When {@code required} is false a guest gets
 * null, but a bad or expired token is still a 401.
 */
@Target(ElementType.PARAMETER)
@Retention(RetentionPolicy.RUNTIME)
public @interface CurrentUser {
    boolean required() default true;

    /** Anyone who is not an administrator gets a 403. */
    boolean admin() default false;
}
