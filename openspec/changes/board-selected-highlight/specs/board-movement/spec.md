## MODIFIED Requirements

### Requirement: Engagement range of the actors

The board SHALL shade around each token the zone its actor reaches with its melee attacks: the longest reach Tactical gives for them, or 5′ when it gives none. An actor with a usable ranged weapon, without attacks or out of the fight SHALL have no zone. While a token is selected only its zone SHALL be drawn, and while it is dragged to place a movement the zone SHALL follow it with a marked edge over the tokens. A View menu SHALL let the user hide and show the zones and, apart from them, the pace circles of the selected token and the arrows and trails of the movements; each choice SHALL be kept in the browser.

#### Scenario: An archer among fighters

- **WHEN** the board shows a fighter with a sword and an archer with a bow
- **THEN** only the fighter has a shaded zone around its token.

#### Scenario: Hide the zones

- **WHEN** the user unchecks Engagement range in the View menu
- **THEN** no zone is drawn, also after loading the board again.

#### Scenario: Place a movement next to an enemy

- **WHEN** the user drags the token of a resolved movement
- **THEN** only its zone is drawn, and it follows the token, so the user sees which enemies it would reach.
