import type { Subclass } from "../../game/roster";
import { Portrait } from "../leaf/Portrait";

/** The higher classes a hero can grow into, each with what it gives and the expert skills that unlock it. */
export const Subclasses = ({ subclasses, tone }: { readonly subclasses: readonly Subclass[]; readonly tone: string }) =>
  subclasses.length === 0 ? null : (
    <section>
      <h3>Высшие классы</h3>
      <ul className="subclasses">
        {subclasses.map((subclass) => (
          <li key={subclass.name}>
            <span className="subclass-icon">
              <Portrait src={subclass.icon} name={subclass.name} tone={tone} />
            </span>
            <div>
              <strong>{subclass.name}</strong>
              <p>{subclass.description}</p>
              <ul className="subclass-skills" aria-label={`Нужны навыки: ${subclass.requires.map((skill) => skill.name).join(", ")}`}>
                {subclass.requires.map((skill) => (
                  <li key={skill.name} title={skill.name}>
                    <Portrait src={skill.icon} name={skill.name} tone={tone} />
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
