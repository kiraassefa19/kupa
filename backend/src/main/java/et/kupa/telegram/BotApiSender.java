package et.kupa.telegram;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
class BotApiSender implements TelegramSender {
    private static final Logger log = LoggerFactory.getLogger(BotApiSender.class);
    private final String token;
    private final RestClient client = RestClient.create("https://api.telegram.org");

    BotApiSender(@Value("${kupa.telegram.bot-token}") String token) {
        this.token = token;
    }

    @Override
    public void send(long chatId, String text, boolean askForContact) {
        if (token.isBlank()) {
            log.warn("Telegram bot token is not set, so no message was sent");
            return;
        }
        Map<String, Object> body = new HashMap<>();
        body.put("chat_id", chatId);
        body.put("text", text);
        body.put("reply_markup", askForContact
                ? Map.of("keyboard", List.of(List.of(Map.of("text", "Share my phone number", "request_contact", true))),
                        "one_time_keyboard", true, "resize_keyboard", true)
                : Map.of("remove_keyboard", true));
        try {
            client.post().uri("/bot{token}/sendMessage", token).body(body).retrieve().toBodilessEntity();
        } catch (RestClientException e) {
            // The exception message contains the URL, and the URL contains the bot token. Do not log it.
            log.warn("Telegram sendMessage failed ({})", e.getClass().getSimpleName());
        }
    }
}
