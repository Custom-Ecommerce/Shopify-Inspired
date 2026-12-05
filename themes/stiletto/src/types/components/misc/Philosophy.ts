export interface PhilosophyProps {
  heading: string;
  title: string;
  /** The seller's own About text, rendered as a plain text node. When set it replaces `title` (the sample's markup). */
  titleText?: string;
  buttonText: string;
  buttonLink: string;
}
