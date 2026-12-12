import { joinRoom } from "trystero";

/** This browser's place at a board shared with one other browser. */
export interface Seat {
  /** Tells the other browser everything said so far; it replaces what was said before. */
  readonly say: (ledger: object) => void;
  readonly leave: () => void;
}

export interface Heard {
  readonly ledger: (from: string, message: unknown) => void;
  readonly opponentOnline: (online: boolean) => void;
}

/** Sits down at the board. The two browsers find each other through public relays and then talk directly. */
export const takeSeat = (boardKey: string, heard: Heard): Seat => {
  const room = joinRoom({ appId: "olden-era-bargain", password: boardKey, maxUsers: 2 }, boardKey);
  const slot = room.makeUserState("ledger", null);
  const reportPresence = () => heard.opponentOnline(Object.keys(room.getPeers()).length > 0);
  slot.onChange((value, context) => {
    if (!context.self && !context.removed && value !== undefined) heard.ledger(context.userId, value);
  });
  room.onPeerJoin(reportPresence);
  room.onPeerLeave(reportPresence);
  return {
    say: (ledger) => void slot.set(JSON.parse(JSON.stringify(ledger))),
    leave: () => void room.leave(),
  };
};
