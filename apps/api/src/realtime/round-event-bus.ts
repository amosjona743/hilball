import { Injectable } from "@nestjs/common";
import { EventEmitter } from "node:events";
import type { MultiplierTickMessage, RoundLifecycleMessage } from "@hilball/shared-types";

export type RoundBusMessage = MultiplierTickMessage | RoundLifecycleMessage;

/**
 * In-process fan-out for round ticks / lifecycle.
 * Redis subscriber (and tests) publish here; the WS gateway subscribes.
 */
@Injectable()
export class RoundEventBus {
  private readonly emitter = new EventEmitter();

  constructor() {
    this.emitter.setMaxListeners(200);
  }

  publish(message: RoundBusMessage): void {
    this.emitter.emit("round", message);
  }

  subscribe(handler: (message: RoundBusMessage) => void): () => void {
    this.emitter.on("round", handler);
    return () => {
      this.emitter.off("round", handler);
    };
  }
}
