import Brand from "./Brand";
import type { Ticket } from "../features/ticket/model";

export default function TicketStage({ ticket, onRestart }: { ticket: Ticket; onRestart: () => void }) {
  const base = import.meta.env.BASE_URL;
  return (
    <div className="ticket-result">
      <article className="ticket" aria-label="Your conference ticket">
        <div className="ticket-content">
          <div className="ticket-event">
            <Brand className="ticket-logo" />
            <p><time dateTime="2025-01-31">Jan 31, 2025</time><span aria-hidden="true"> / </span><span className="sr-only">, </span>Austin, TX</p>
          </div>
          <div className="ticket-attendee">
            <img className="ticket-avatar" src={ticket.avatar.src} alt="" />
            <div className="ticket-attendee-details">
              <h2>{ticket.name}</h2>
              <p className="ticket-github">
                <img src={`${base}images/icon-github.svg`} width="22" height="22" alt="" />
                <span><span className="sr-only">GitHub username: </span>{ticket.github}</span>
              </p>
            </div>
          </div>
        </div>
        <div className="ticket-number"><span className="sr-only">Ticket number: </span>{ticket.number}</div>
      </article>
      <button className="secondary-button" type="button" onClick={onRestart}>Generate another ticket</button>
    </div>
  );
}
