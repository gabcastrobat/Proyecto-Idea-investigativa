import Link from "next/link";
import { redirect } from "next/navigation";
import { BoardView } from "@/components/BoardView";
import { getCurrentUser } from "@/lib/auth/session";
import { LEVELS } from "@/lib/game/levels";

export default async function Home() {
  if (await getCurrentUser().catch(() => null)) redirect("/levels");
  const classic = LEVELS.find((l) => l.slug === "c1")!;
  return (
    <div className="wrap">
      <section className="hero">
        <div>
          <h1>Saca la pieza dorada por la ranura</h1>
          <p>
            Klotski es un rompecabezas chino de bloques deslizantes. Mueve las piezas de madera, abre camino y lleva el
            bloque grande hasta la salida con la menor cantidad de movimientos.
          </p>
          <div className="actions">
            <Link href="/register" className="btn">Crear cuenta y jugar</Link>
            <Link href="/login" className="btn ghost">Ya tengo cuenta</Link>
          </div>
        </div>
        <BoardView board={classic.board} pieces={classic.pieces} label="Tablero clásico Huarong Dao" />
      </section>
      <section className="facts">
        <div>
          <h2>23 niveles con dificultad medida</h2>
          <p>Del tutorial de un movimiento al tablero de 150. Cada óptimo lo calcula un solver, así que las estrellas son justas.</p>
        </div>
        <div>
          <h2>Un desafío nuevo cada día</h2>
          <p>Todos juegan el mismo tablero. Complétalo días seguidos para mantener la racha y subir en la tabla del día.</p>
        </div>
        <div>
          <h2>Logros y pistas que se ganan</h2>
          <p>Resuelve sin ayuda para ganar pistas. Compite con amigos por estrellas y puntaje.</p>
        </div>
      </section>
    </div>
  );
}
