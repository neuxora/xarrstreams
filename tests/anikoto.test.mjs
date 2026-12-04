import test from "node:test";
import assert from "node:assert/strict";
import {
  parseAnikotoDataId,
  parseAnikotoEpisodeListHtml,
  parseAnikotoSearchHtml,
  parseAnikotoServerListHtml,
} from "../src/lib/anikoto.ts";

test("parseAnikotoSearchHtml extracts slug, title, and year", () => {
  const html = `
    <div class="scaff items">
      <a class="item" href="https://anikototv.bz/watch/black-clover-g7tjy">
        <div class="poster"><span><img src="https://cdn.anipixcdn.co/thumb.jpg"></span></div>
        <div class="info">
          <div class="name d-title" data-jp="Black Clover">Black Clover</div>
          <div class="meta">
            <span class="dot rating">PG-13</span>
            <span class="dot text-gray2"><i class="fas fa-star"></i> 7.29</span>
            <span class="dot">TV</span> <span class="dot">2017</span>
          </div>
        </div>
      </a>
      <a class="item" href="/watch/black-clover-season-2">
        <div class="info">
          <div class="name d-title" data-jp="Black Clover 2nd Season">Black Clover Season 2</div>
          <div class="meta"><span class="dot">2026</span></div>
        </div>
      </a>
    </div>
  `;

  const parsed = parseAnikotoSearchHtml(html);
  assert.deepEqual(parsed, [
    { slug: "black-clover-g7tjy", title: "Black Clover", year: "2017" },
    {
      slug: "black-clover-season-2",
      title: "Black Clover Season 2",
      year: "2026",
    },
  ]);
});

test("parseAnikotoDataId extracts anime numeric data-id from watch page", () => {
  const html = `
    <div id="watch-main" class="layout-page-watchtv" data-id="2121" data-url="https://anikototv.bz/watch/black-clover-g7tjy">
      <div id="w2g-create" data-anime-id="2121"></div>
    </div>
  `;
  assert.equal(parseAnikotoDataId(html), "2121");
  assert.equal(parseAnikotoDataId("<div>empty</div>"), null);
});

test("parseAnikotoEpisodeListHtml parses episode numbers, MAL IDs, audio flags, and server tokens", () => {
  const html = `
    <ul>
      <li>
        <a href="https://anikototv.bz/watch/black-clover-g7tjy/ep-1"
           data-id="37933"
           data-num="1"
           data-mal="34572"
           data-sub="1"
           data-dub="1"
           data-ids="TOKEN_EP_1">1</a>
      </li>
      <li>
        <a href="https://anikototv.bz/watch/black-clover-g7tjy/ep-2"
           data-num="2"
           data-sub="1"
           data-dub="0"
           data-ids="TOKEN_EP_2">2</a>
      </li>
    </ul>
  `;

  const episodes = parseAnikotoEpisodeListHtml(html);
  assert.deepEqual(episodes, [
    {
      num: 1,
      malId: 34572,
      sub: true,
      dub: true,
      serverToken: "TOKEN_EP_1",
    },
    {
      num: 2,
      malId: null,
      sub: true,
      dub: false,
      serverToken: "TOKEN_EP_2",
    },
  ]);
});

test("parseAnikotoServerListHtml splits sub and dub servers cleanly", () => {
  const html = `
    <div class="servers">
      <div class="type" data-type="sub">
        <label>SUB</label>
        <ul>
          <li data-sv-id="323" data-link-id="LINK_SUB_HD1">HD-1</li>
          <li data-sv-id="8e4" data-link-id="LINK_SUB_VIDPLAY">VidPlay</li>
        </ul>
      </div>
      <div class="type" data-type="dub">
        <label>DUB</label>
        <ul>
          <li data-sv-id="323" data-link-id="LINK_DUB_HD1">HD-1</li>
          <li data-sv-id="8e4" data-link-id="LINK_DUB_VIDPLAY">VidPlay</li>
        </ul>
      </div>
    </div>
  `;

  const servers = parseAnikotoServerListHtml(html);
  assert.deepEqual(servers, {
    sub: [
      { name: "HD-1", linkId: "LINK_SUB_HD1" },
      { name: "VidPlay", linkId: "LINK_SUB_VIDPLAY" },
    ],
    dub: [
      { name: "HD-1", linkId: "LINK_DUB_HD1" },
      { name: "VidPlay", linkId: "LINK_DUB_VIDPLAY" },
    ],
  });
});
