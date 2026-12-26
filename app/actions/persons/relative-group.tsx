import { type Handle, type RemixNode } from "remix/component"

type Props = {
  /** What stands under the relatives: who is missing, or how many others there are. */
  addition?: RemixNode
  /** A `RelativeRow` for each. */
  children?: RemixNode[]
  /** The heading of the card around is one level above. */
  level?: 3 | 4
  title: string
}

/** One kind of relatives in the `RelativeGroups`. With nobody and nothing to say it is not there. */
export function RelativeGroup(handle: Handle<Props>) {
  return () => {
    const { addition, children = [], level = 3, title } = handle.props
    const Heading = level === 3 ? "h3" : "h4"
    if (children.length === 0 && !addition) return null
    return (
      <section>
        <Heading>{title}</Heading>
        {children.length > 0 && <ul role="list">{children}</ul>}
        {addition && <p>{addition}</p>}
      </section>
    )
  }
}