/**
 * Converse's chat client reads replies from a fetch response as a stream of
 * events. React Native's own fetch cannot hand a body over as it arrives, so
 * the app swaps in a fetch that can, plus the stream and text decoding
 * globals it relies on. Imported first, before anything else runs.
 */
import { TextDecoder, TextEncoder } from 'text-encoding';
import { ReadableStream } from 'web-streams-polyfill';
import { fetch as streamingFetch, Headers, Request, Response } from 'react-native-fetch-api';

const globals = globalThis as Record<string, unknown>;

globals.ReadableStream ??= ReadableStream;
globals.TextEncoder ??= TextEncoder;
globals.TextDecoder = TextDecoder;
globals.Headers = Headers;
globals.Request = Request;
globals.Response = Response;
globals.fetch = (input: RequestInfo, init: RequestInit = {}) =>
  streamingFetch(input, { ...init, reactNative: { textStreaming: true } });
