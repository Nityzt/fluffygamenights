package com.fluffygamenights.store.service;

import com.fluffygamenights.store.model.Order;
import com.fluffygamenights.store.model.User;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/** Sends the order confirmation in the background. A mail failure never affects the order. */
@Service
public class MailService {
    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String from;

    public MailService(ObjectProvider<JavaMailSender> sender, @Value("${fgn.mail-from}") String from) {
        this.sender = sender;
        this.from = from;
    }

    @Async
    public void confirmOrder(User user, Order order) {
        JavaMailSender mail = sender.getIfAvailable();
        if (mail == null) return; // no SMTP host configured
        String lines = order.items().stream()
                .map(i -> "%d x %s  %s".formatted(i.qty(), i.nameSnapshot(), money(i.unitPriceCents() * i.qty())))
                .collect(Collectors.joining("\n"));
        var message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(user.email());
        message.setSubject("Your order " + order.orderNumber());
        message.setText("""
                Hi %s,

                Thanks for your order %s.

                %s

                Subtotal  %s
                Tax       %s
                Total     %s

                fluffygamenights
                """.formatted(user.firstName(), order.orderNumber(), lines, money(order.subtotalCents()),
                money(order.taxCents()), money(order.totalCents())));
        try {
            mail.send(message);
        } catch (MailException e) {
            log.warn("Could not send the confirmation for {}: {}", order.orderNumber(), e.getMessage());
        }
    }

    private static String money(int cents) {
        return "$%d.%02d".formatted(cents / 100, cents % 100);
    }
}
