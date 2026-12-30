import { useLayoutEffect, useRef, useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import TicketStage from "./components/TicketStage";
import FormStage from "./components/FormStage";
import type { Ticket } from "./features/ticket/model";

export default function App() {
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hasNavigated = useRef(false);

  useLayoutEffect(() => {
    if (hasNavigated.current) heading.current?.focus();
    document.title = ticket ? "Your ticket is ready | Coding Conf" : "Conference ticket generator | Coding Conf";
  }, [ticket]);

  return (
    <div className="site">
      <Header />
      <main className={`main-content${ticket ? " main-content--ticket" : ""}`}>
        <div className="intro">
          <h1 ref={heading} tabIndex={-1}>
            {ticket ? (
              <>Congrats, <span className="gradient-text">{ticket.name}!</span> Your ticket is ready.</>
            ) : "Your Journey to Coding Conf 2025 Starts Here!"}
          </h1>
          <p>
            {ticket ? (
              <>Your ticket was generated for <span className="accent-text">{ticket.email}</span>. No email is sent in this demo.</>
            ) : "Create your personalized ticket for Coding Conf 2025."}
          </p>
        </div>
        {ticket ? (
          <TicketStage ticket={ticket} onRestart={() => setTicket(null)} />
        ) : (
          <FormStage onGenerate={(generated) => {
            hasNavigated.current = true;
            setTicket(generated);
          }} />
        )}
      </main>
      <Footer />
    </div>
  );
}
