// Package door is a test room that only admits holders of the foundry key.
package door

import "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"

type room struct{}

func (r *room) Look(v *undercroft.Visit) string { return "A round door, now open." }

func (r *room) Admit(v *undercroft.Visit) (bool, string) {
	if v.Has(undercroft.ItemID("gno.land/r/test/uc/foundry", "key")) {
		return true, ""
	}
	v.Say("A voice behind the door: no key, no entry.")
	return false, "It is locked."
}

func Plant(cur realm, x, y int) int {
	return undercroft.Dig(cross(cur), x, y, "Test Door", "Locked unless you carry a key.", &room{})
}
