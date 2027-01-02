# Mini games

Chosen by the owner on 2027-01-01, after playing mock-ups: [Catch!](mockups/play/50-catch.html) and [Tall tower](mockups/play/51-tower.html), and then [Chop chop!](mockups/play/56-chop.html) and [Durian down!](mockups/play/57-durians.html). They hang between the animals on the [coin jar page](mockups/play/49-mini-games.html), and coins unlock them.

## Unlocking

- **The line:** an animal and a game in turn, as long as there are games. Then the other animals. An animal is a round picture, a game a square one.
- **Prices:** Catch! 30 coins, Tall tower 80, Chop chop! 100, Durian down! 150. A game is paid once and can be played as often as one likes.
- **A tap on a locked game** opens the same card as for an animal, with "Unlock for 30 coins" or "20 more coins to go". After paying, the card stays and says "Play", so the coins are seen to go before the game starts.
- **A tap on an unlocked game** starts it. Its slip says "Play" and has the mint checkmark.
- **Games never earn coins.** Receipts stay the only way to get them, so that nobody opens the app only for the coins. Only the test control, with `?test` in the address, can add coins to try things with.
- **With an account** the games and best scores come back on another phone. A game that was unlocked on two phones is paid once, and the better score stays.
- **An older version** of the app, still open somewhere, can save without a game that it does not know. Then the coins that were paid come back.

## Every game

- One thumb, and no explaining: a hand shows what to do until the first touch. Nothing can be lost before that.
- The score is at the top, in line with the back arrow. The back arrow leads to the coin jar.
- At the end a card shows the score, "Best 21" or "Your best yet!", "Play again" and "Done".
- No sound, because people play in shops and on trains.
- With reduced motion there is no shaking and there are no crumbs. The game itself still moves.
- On a computer: the arrow keys move the basket, and the space bar drops a grocery. In Chop chop! the space bar cuts straight across the middle. In Durian down! the arrow keys pull the sling, and the space bar lets go and splits the grapes.

## Catch!

Slide the basket under falling groceries. It follows the finger wherever that is, so the thumb never covers it. Three on the floor and it is over, and the three dots at the top count down. A durian hurts and costs a dot too, so let it fall. Each grocery falls a bit away from the last one, so the basket can never stay in one place. It gets quicker all the time, most of it in the first half minute, so a usual round takes less than a minute.

## Tall tower

Tap to drop the grocery that swings on the line. The first always lands. One that lands on the middle is "Perfect!" and steadies the tower. The tower stands as a real one would. What lies above a grocery has to have its weight above the spot where the two touch. So one that lands too far out tips over, and so does a staircase to one side, though each step alone would hold. Then the part above falls, and that is the end. A grocery on the other side can balance the tower again. It bends to the side where it is about to tip, as a warning. A narrow top, such as that of the milk, holds less. The tower sways more the higher it gets, past clouds and up to the stars.

## Chop chop!

Groceries jump up from behind the counter, and a swipe cuts them in two. The first one waits in the air until it is cut. Three that get away and it is over, and the three dots at the top count down. A durian is too hard to cut: trying says "Ouch!", costs a dot and ends the swipe. Three or more in one swipe count double, with "Nice! +3". More of them come, closer together, for a bit more than a minute. The cut pieces have no face.

## Durian down!

Pull back the slingshot, let go, and knock every durian off the stacks of groceries. The finger can pull anywhere, so it never covers the fruit, and dots show the start of the way it will fly. A durian is gone when it is hit, when it falls to the floor or when something lands on it.

- **Levels:** six, each with a few throws. The fruits that are left stand in front. "Level 3" is at the top in place of a score.
- **Grapes** split in three at a tap while they fly. A hand shows it in the first levels.
- **Out of throws:** the card says "Level 3", "2 durians left", "Try again" and "Done". The same level starts again.
- **A cleared level stays cleared,** also after leaving. The game opens at the next one. After all six the card says "All clear!", and it starts from the first again. That second time is only for fun and is not saved.
- Falling and stacking is done by [Matter.js](https://brm.io/matter-js/), which is free to use (MIT).
