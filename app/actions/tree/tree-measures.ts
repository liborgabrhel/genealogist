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
/** From this width of the canvas the choice of generations is in one row with them (11x). */
export const WIDE_CANVAS = 640
/** The row of that choice in a narrower canvas, where it is not on a phone. */
export const CHOICE_HEIGHT = 40
/** The panel beside the tree. */
export const PANEL_WIDTH = 344
/** The legend under the tree, with the line over it. */
export const LEGEND_HEIGHT = 41
/** What each further line of it adds. */
export const LEGEND_LINE = 32
/** From this width of the canvas the whole legend fits in one line, with two digits in each number (11ab). */
export const ONE_LINE_LEGEND = 1084
/** From this one its switches do. */
export const TWO_LINE_LEGEND = 634
/** From this one the whole legend does with the sample of a former partner in it (11i). */
export const ONE_LINE_FORMER_LEGEND = 1218
/**
 * From this one its samples do. Without the one of a former partner they fit in every canvas but on a phone.
 * Both have a few pixels to spare, because a system draws the same letters up to a pixel or two wider.
 */
export const FORMER_SAMPLES = 614
/** The canvas is never lower than the tree as it is opened, with two generations up and one down. */
export const LOWEST_CANVAS = 596

/** From the top of one row to the top of the next, where the lines between them fit. */
export const ROW_STEP = 156
export const PARENTS_TOP = -ROW_STEP
export const CHILDREN_TOP = 168

/** Heights of horizontal lines. */
export const LINE_STEP = 12
/** How many steps fit between two rows. With more the rows are farther from each other. */
export const FREE_LINE_STEPS = 3
/** The middle of the lines over a row, from its top, where nobody but parents and children stands. */
export const LINES_MIDDLE = -22
export const SHARED_SIBLINGS_LINE = -30
/** One for each group of siblings by the parents they share; the second skips the line of them all. */
export const HALF_SIBLING_LINES = [-54, -42, -18]
export const PARTNERS_LINE = 12
/** Under the row of the anchor, one alone and the middle of more. */
export const CHILDREN_LINE = 140
export const CHILDREN_LINES_MIDDLE = 132

/** A line that would end this near to its stem goes straight down instead. */
export const STRAIGHT = 12