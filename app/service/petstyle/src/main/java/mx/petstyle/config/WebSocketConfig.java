package mx.petstyle.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * WebSocket + STOMP con SockJS habilitado como fallback de transporte.
 * SockJS negocia automaticamente WebSocket, HTTP streaming o long-polling,
 * por si el proxy/infra no permite upgrade a WS.
 *
 * Como ultimo recurso el cliente puede forzar VITE_REALTIME_MODE=polling,
 * caso en el que la UI se refresca solo con TanStack Query (refetchInterval 15 s).
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        // Topics usados por el cliente (p. ej. /topic/tracking)
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }
}
