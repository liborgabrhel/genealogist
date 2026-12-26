/*
 * The measures of the tree (11e, 11h, 11i, 11j). The middle of the anchor is at 0, and so is the top of the
 * anchor's row.
 */

export const NODE_WIDTH = 176
export const NODE_HEIGHT = 60
/** The siblings who have no node are only counted, on the left end of the row. */
export const COUNT_WIDTH = 112

export const HALF_NODE = NODE_WIDTH / 2
export const GAP = 24
export const STEP = NODE_WIDTH + GAP
/** From the middle of a couple to each of the two. */
export const HALF_STEP = STEP / 2
/** Between the parents of one person and those of another. */
export const BLOCK_GAP = 40
/** Between the children of one couple and those of another. */
export const GROUP_GAP = 56
export const PADDING = 24

/** How many siblings stand beside the anchor. */
export const SHOWN_SIBLINGS = 3

/** Inside of a row: the name of the row is above its nodes. */
export const NODE_TOP = 26
export const NODE_MIDDLE = NODE_TOP + NODE_HEIGHT / 2
export const NODE_BOTTOM = NODE_TOP + NODE_HEIGHT

export const ROW_HEIGHT = 100
/** The kinship of each person is written under their node. */
export const ANCHOR_ROW_HEIGHT = 116
export const BOTTOM_PADDING = 16
/** For the sentence under an anchor who has nobody. */
export const SENTENCE_HEIGHT = 50

/** The buttons over the tree, with the line under them. */
export const CONTROLS_HEIGHT = 49
/** The legend under the tree, with the line over it. */
export const LEGEND_HEIGHT = 41

export const PARENTS_TOP = -156
export const GRANDPARENTS_TOP = PARENTS_TOP - 156
export const CHILDREN_TOP = 168

/** Heights of horizontal lines. */
export const LINE_STEP = 12
export const GRANDPARENTS_LINE = -178
export const SHARED_SIBLINGS_LINE = -30
/** One for each group of siblings by the parents they share; the second skips the line of them all. */
export const HALF_SIBLING_LINES = [-54, -42, -18]
export const PARTNERS_LINE = 12
export const CHILDREN_LINE = 140
export const CHILDREN_LINES_MIDDLE = 132

/** A line that would end this near to its stem goes straight down instead. */
export const STRAIGHT = 12