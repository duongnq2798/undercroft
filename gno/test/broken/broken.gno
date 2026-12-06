// Package broken is a test room whose Look always panics.
package broken

import "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"

type room struct{}

func (r *room) Look(v *undercroft.Visit) string { panic("the ceiling caves in") }

func Plant(cur realm, x, y int) int {
	return undercroft.Dig(cross(cur), x, y, "Test Ruin", "Unstable.", &room{})
}
