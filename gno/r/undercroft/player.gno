package undercroft

import (
	"chain/runtime"
	"strconv"

	"gno.land/p/nt/avl/v0"
)

// player is one explorer.
type player struct {
	addr    address
	handle  string
	at      int       // room id
	inv     *avl.Tree // item id -> int
	seen    *avl.Tree // padded room id -> visits
	journal [journalLen]string
	jn      int
	scene   string // the last thing the player saw, in full
	steps   int
	joined  int64
}

func newPlayer(addr address) *player {
	return &player{
		addr:   addr,
		handle: gnomeName(addr),
		inv:    avl.NewTree(),
		seen:   avl.NewTree(),
		joined: runtime.ChainHeight(),
	}
}

func getPlayer(addr address) *player {
	v := players.Get(addr.String())
	if v == nil {
		return nil
	}
	return v.(*player)
}

func (p *player) note(line string) {
	p.journal[p.jn%journalLen] = "`" + strconv.FormatInt(runtime.ChainHeight(), 10) + "` " + line
	p.jn++
}

// notes returns the journal, newest first.
func (p *player) notes() []string {
	var out []string
	for i := p.jn - 1; i >= 0 && i >= p.jn-journalLen; i-- {
		out = append(out, p.journal[i%journalLen])
	}
	return out
}

func (p *player) count(id string) int {
	v := p.inv.Get(id)
	if v == nil {
		return 0
	}
	return v.(int)
}

func (p *player) add(id string, n int) int {
	c := p.count(id) + n
	if c > InventoryCap {
		c = InventoryCap
	}
	if c <= 0 {
		p.inv.Remove(id)
		return 0
	}
	p.inv.Set(id, c)
	return c
}

func (p *player) visitsTo(id int) int {
	v := p.seen.Get(roomKey(id))
	if v == nil {
		return 0
	}
	return v.(int)
}

func (p *player) explored() int { return p.seen.Size() }

func roomKey(id int) string {
	s := strconv.Itoa(id)
	for len(s) < 5 {
		s = "0" + s
	}
	return s
}

// handleOf returns a display name for an address: the player's chosen
// handle, else a deterministic gnome name.
func handleOf(addr address) string {
	if p := getPlayer(addr); p != nil {
		return p.handle
	}
	return gnomeName(addr)
}

var (
	firstNames = []string{"Bramble", "Tilly", "Fennick", "Odo", "Marigold", "Pip", "Hazel", "Corwin", "Wren", "Bartle",
		"Juniper", "Nim", "Tobias", "Clover", "Ansel", "Posy", "Rook", "Elsie", "Fable", "Quill"}
	lastNames = []string{"Copperkettle", "Underbough", "Mossfoot", "Tallowick", "Brightlode", "Pebbleworth", "Ashcombe",
		"Gearwhistle", "Thimbleroot", "Lanternjaw", "Oakrind", "Saltmarsh", "Burrowell", "Flintwhisker", "Dimbledew", "Cinderhob"}
)

// gnomeName derives a stable, friendly name from an address.
func gnomeName(addr address) string {
	s := addr.String()
	var h uint32 = 2166136261
	for i := 0; i < len(s); i++ {
		h ^= uint32(s[i])
		h *= 16777619
	}
	return firstNames[h%uint32(len(firstNames))] + " " + lastNames[(h/97)%uint32(len(lastNames))]
}
