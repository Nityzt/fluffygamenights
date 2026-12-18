package com.fluffygamenights.store.config;

import com.fluffygamenights.store.dao.UserDao;
import com.fluffygamenights.store.model.User;
import com.fluffygamenights.store.service.ApiException;
import com.fluffygamenights.store.service.TokenService;
import com.fluffygamenights.store.web.CurrentUser;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Turns the Authorization header into the {@link CurrentUser} controller argument. */
@Configuration
public class WebConfig implements WebMvcConfigurer, HandlerMethodArgumentResolver {
    private final TokenService tokens;
    private final UserDao users;

    public WebConfig(TokenService tokens, UserDao users) {
        this.tokens = tokens;
        this.users = users;
    }

    @Override
    public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
        resolvers.add(this);
    }

    @Override
    public boolean supportsParameter(MethodParameter p) {
        return p.hasParameterAnnotation(CurrentUser.class);
    }

    @Override
    public Object resolveArgument(MethodParameter p, ModelAndViewContainer m, NativeWebRequest request,
                                  WebDataBinderFactory f) {
        CurrentUser rule = p.getParameterAnnotation(CurrentUser.class);
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header == null && !rule.required()) return null;
        User user = users.find(tokens.userId(header)).orElseThrow(ApiException::unauthenticated);
        if (rule.admin() && !user.isAdmin()) {
            throw new ApiException(403, "FORBIDDEN", "Administrators only");
        }
        return user;
    }
}
