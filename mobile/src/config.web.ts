/**
 * In the browser the app is served by the agent server itself, which tells
 * the page where its API is.
 */
export const API_BASE = document.getElementById('app')?.dataset.api ?? `${window.location.origin}/api`;

/**
 * Browsers read a reply as it streams.
 */
export const CHAT_CONNECTION = 'web';

export const DEVICE_NAME = 'web';
