import { navigator, timeTracker } from "@drincs/nqtr";
import { camera, movement, scrolloria } from "@drincs/scrolloria";
import { useEffect, useState } from "react";
import { advanceTime, hasSave, load, save } from "./scene";
import { CHARACTERS } from "./world";

interface Props {
    /** Receive the messages of the game. */
    subscribe: (listener: (message: string) => void) => () => void;
}

export default function App({ subscribe }: Props) {
    const [, refresh] = useState(0);
    const [messages, setMessages] = useState<{ id: number; text: string }[]>([]);

    useEffect(() => {
        const timer = setInterval(() => refresh((n) => n + 1), 100);
        return () => clearInterval(timer);
    }, []);
    useEffect(() => {
        let id = 0;
        return subscribe((text) => setMessages((old) => [{ id: id++, text }, ...old].slice(0, 6)));
    }, [subscribe]);

    const teleport = (id: string) => {
        const roomId =
            scrolloria.characters.getState(id)?.roomId === "park" ? "street" : "park";
        void movement.teleport(id, { roomId, x: 200 });
    };

    return (
        <aside className="panel">
            <h1>Scrolloria playground</h1>
            <p>
                Arrows or A and D to walk, Shift to run, Space or Enter to talk. Up and down to look
                there, and to go through the door of the house. Click to go somewhere, or on
                a character to talk to it. Mouse wheel to zoom.
            </p>
            <p>Walk beyond the right side of the street to reach the park.</p>

            <h2>
                {navigator.currentRoomId}, day {timeTracker.currentDate}, {timeTracker.currentTime}
                :00
            </h2>
            <p>Emma is in the street from 8 to 12, then in the park until 20.</p>
            <button type="button" onClick={() => advanceTime(1)}>
                +1 hour
            </button>
            <button type="button" onClick={() => advanceTime(4)}>
                +4 hours
            </button>

            <h2>Characters</h2>
            <table>
                <tbody>
                    {CHARACTERS.map((id) => {
                        const state = scrolloria.characters.getState(id);
                        return (
                            <tr key={id}>
                                <td>{id}</td>
                                <td>
                                    {state?.roomId ?? "away"}
                                    {state?.x !== undefined && ` ${Math.round(state.x)}`}
                                </td>
                                <td>{state?.isMoving ? state.movementId : "still"}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            <h2>
                Camera: {Math.round(camera.x)}, zoom {camera.zoom.toFixed(1)}
            </h2>
            {CHARACTERS.map((id) => (
                <button
                    key={id}
                    type="button"
                    disabled={camera.target === id}
                    onClick={() => camera.follow(id)}
                >
                    Follow {id}
                </button>
            ))}

            <button type="button" onClick={() => camera.zoomTo(1)}>
                Reset zoom
            </button>

            <h2>Teleport to the other room</h2>
            {CHARACTERS.map((id) => (
                <button key={id} type="button" onClick={() => teleport(id)}>
                    {id}
                </button>
            ))}

            <h2>Behaviors</h2>
            <button type="button" onClick={() => scrolloria.behavior.follow("emma", "mc", { movement: "run" })}>
                Emma chases you
            </button>
            <button type="button" onClick={() => scrolloria.behavior.stop("emma")}>
                Emma stops
            </button>
            <button type="button" onClick={() => scrolloria.behavior.follow("liam", "mc", { betweenRooms: true })}>
                Liam follows you
            </button>

            <h2>Save</h2>
            <button type="button" onClick={save}>
                Save
            </button>
            <button type="button" disabled={!hasSave()} onClick={load}>
                Load
            </button>

            <h2>Events</h2>
            <ol>
                {messages.map(({ id, text }) => (
                    <li key={id}>{text}</li>
                ))}
            </ol>
        </aside>
    );
}
