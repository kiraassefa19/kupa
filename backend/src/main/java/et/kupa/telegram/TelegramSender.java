package et.kupa.telegram;

public interface TelegramSender {
    void send(long chatId, String text, boolean askForContact);
}
