export type SpeakerCharacter = "human" | "elf" | "dwarf";
export type Role = "speaker" | "listener";

export const CHARACTER_AVATAR: Record<SpeakerCharacter, string> = {
  human: "🧑",
  elf: "🧝",
  dwarf: "🧔‍♂️"
};

export const BARTENDER_AVATAR = "🧑‍🍳";

export function getAvatar(role: Role, character: SpeakerCharacter | null) {
  if (role === "listener") return BARTENDER_AVATAR;
  if (character && CHARACTER_AVATAR[character]) return CHARACTER_AVATAR[character];
  return CHARACTER_AVATAR.human;
}

export function getCharacterLabel(character: SpeakerCharacter | null) {
  if (!character) return null;
  const map: Record<SpeakerCharacter, string> = {
    human: "Human",
    elf: "Elf",
    dwarf: "Dwarf"
  };
  return map[character];
}
