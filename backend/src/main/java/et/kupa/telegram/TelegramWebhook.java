package et.kupa.telegram;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import com.fasterxml.jackson.annotation.JsonProperty;

import io.swagger.v3.oas.annotations.Hidden;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import et.kupa.auth.AuthService;
import et.kupa.common.ApiException;

@RestController
class TelegramWebhook {
    record Update(Message message) {
    }

    record Message(From from, Chat chat, String text, Contact contact) {
    }

    record From(long id) {
    }

    record Chat(long id, String type) {
    }

    record Contact(@JsonProperty("phone_number") String phoneNumber, @JsonProperty("user_id") Long userId,
            @JsonProperty("first_name") String firstName) {
    }

    private final AuthService auth;
    private final TelegramSender sender;
    private final String secret;

    TelegramWebhook(AuthService auth, TelegramSender sender,
            @Value("${kupa.telegram.webhook-secret}") String secret) {
        this.auth = auth;
        this.sender = sender;
        this.secret = secret;
    }

    @Hidden
    @PostMapping("/api/v1/telegram/webhook")
    void receive(@RequestHeader(name = "X-Telegram-Bot-Api-Secret-Token", defaultValue = "") String given,
            @RequestBody Update update) {
        if (secret.isBlank() || !MessageDigest.isEqual(secret.getBytes(StandardCharsets.UTF_8),
                given.getBytes(StandardCharsets.UTF_8))) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Bad webhook secret");
        }
        Message message = update.message();
        if (message == null || message.from() == null || message.chat() == null
                || !"private".equals(message.chat().type())) {
            return;
        }
        long chatId = message.chat().id();
        if (message.contact() != null) {
            receiveContact(chatId, message.from().id(), message.contact());
        } else if (message.text() != null && message.text().startsWith("/start ")
                && auth.attachChat(message.text().substring(7).trim(), chatId)) {
            sender.send(chatId, "Welcome to Kupa. Tap the button to verify your phone number.", true);
        } else {
            sender.send(chatId, "Open the Kupa app and tap Continue with Telegram.", false);
        }
    }

    private void receiveContact(long chatId, long senderId, Contact contact) {
        // A forwarded or attached contact belongs to someone else.
        if (contact.userId() == null || contact.userId() != senderId) {
            sender.send(chatId, "Please share your own number with the button.", true);
            return;
        }
        String name = contact.firstName() == null || contact.firstName().isBlank() ? "Member" : contact.firstName();
        try {
            auth.verifyContact(chatId, senderId, contact.phoneNumber(), name).ifPresentOrElse(
                    code -> sender.send(chatId, "Your Kupa code is " + code
                            + "\nType it into the app. Never share it with anyone.", false),
                    () -> sender.send(chatId, "That login expired. Start again from the app.", false));
        } catch (ApiException e) {
            // Answer normally: an error status would make Telegram send the same update again and again.
            sender.send(chatId, e.getReason(), false);
        }
    }
}
