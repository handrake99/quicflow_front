import { useState, useRef, useEffect, useCallback } from 'react';

export const useQuic = (url) => {
    const [status, setStatus] = useState('disconnected'); // disconnected, connecting, connected, error
    const [error, setError] = useState(null);
    const transportRef = useRef(null);
    const writerRef = useRef(null);

    // Build a generic log reader that waits for incoming unidirectional streams or datagrams
    // For this simple example, we assume the server sends logs via a unidirectional stream.

    const connect = useCallback(async () => {
        if (!url) return;

        try {
            setStatus('connecting');
            setError(null);

            const transport = new WebTransport(url);
            transportRef.current = transport;

            await transport.ready;
            setStatus('connected');

            // Setup writer for sending messages (Chat)
            // Usually chat is bidirectional. We can open a bidirectional stream or use datagrams.
            // Let's assume we open a bidirectional stream for the "Chat" session.
            // OR we just create a stream per message? 
            // Efficient way: Open one stream for control/chat.
            // Simple way for "chat input": Create a stream, write, close. 
            // But typically we keep a session open.

            // Let's try to establish a writer stream or just use datagrams if simple.
            // User said "input -> send to server -> receive response".
            // Bidirectional stream seems best.

        } catch (err) {
            console.error("Connection failed", err);
            setError(err.toString());
            setStatus('error');
        }
    }, [url]);

    const disconnect = useCallback(() => {
        if (transportRef.current) {
            transportRef.current.close();
            transportRef.current = null;
            setStatus('disconnected');
        }
    }, []);

    const sendMessage = async (text) => {
        if (!transportRef.current || status !== 'connected') return;

        try {
            // Create a bidirectional stream for this message (Request-Response pattern)
            const stream = await transportRef.current.createBidirectionalStream();
            const writer = stream.writable.getWriter();
            await writer.write(new TextEncoder().encode(text));
            await writer.close();

            // Read response
            const reader = stream.readable.getReader();
            const { value, done } = await reader.read();
            reader.releaseLock();

            if (value) {
                return new TextDecoder().decode(value);
            }
        } catch (e) {
            console.error("Send failed", e);
            throw e;
        }
    };

    // Function to listen for server initialized streams (logs)
    const listenForLogs = async (onLog) => {
        if (!transportRef.current) return;

        try {
            const reader = transportRef.current.incomingUnidirectionalStreams.getReader();
            while (true) {
                const { value: stream, done } = await reader.read();
                if (done) break;

                // Read from the stream
                readStream(stream, onLog);
            }
        } catch (e) {
            console.log("Log listener ended", e);
        }
    };

    const readStream = async (stream, onLog) => {
        const reader = stream.getReader();
        try {
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                onLog(new TextDecoder().decode(value));
            }
        } catch (e) {
            // Stream error
        }
    }

    return {
        status,
        error,
        connect,
        disconnect,
        sendMessage,
        transport: transportRef.current,
        listenForLogs
    };
};
