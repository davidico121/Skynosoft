# Klaviyo drag-and-drop template JSON patterns

For `create_or_update_dnd_email_template`. Body is `{"data":{"type":"template","attributes":{...}}}`.
Create: `attributes` has `name`, `editor_type` "SYSTEM_DRAGGABLE", `definition`.
Update: set `data.id` to the template id, send `name` and the FULL `definition` (no partial updates).
If the template already contains universal blocks or sections, its definition cannot be updated.

## Definition skeleton
```json
{
  "body": {
    "properties": {},
    "styles": {"background_color": "<BG>", "width": 600},
    "sections": [ <section>, <section>, ... ]
  },
  "styles": [
    {"style_type": "base-styles", "properties": {}, "styles": {"content_background_color": "<BG>"}},
    {"style_type": "text-styles", "styles": {"color": "#1A1817", "font_family": "Arial, Helvetica, sans-serif", "font_size": 16, "line_height": 1.5, "text_align": "left"}},
    {"style_type": "heading-1-styles", "styles": {"font_size": 32, "font_weight": "700"}},
    {"style_type": "heading-2-styles", "styles": {"font_size": 26, "font_weight": "700"}},
    {"style_type": "heading-3-styles", "styles": {"font_size": 20, "font_weight": "700"}},
    {"style_type": "heading-4-styles", "styles": {"font_size": 16, "font_weight": "700"}},
    {"style_type": "link-styles", "styles": {"color": "#BA7517", "text_decoration": "underline"}},
    {"style_type": "mobile-styles", "properties": {}, "styles": {}}
  ]
}
```
`styles` must hold exactly one of each of the eight types.

## Full-width strip (one section, one row, one column, one image)
```json
{"content_type": "section", "type": "section",
 "data": {"properties": {}, "display_options": {"show_on": "all"},
          "styles": {"background_color": "<BG>", "content_color": "<BG>", "content_color_type": "section",
                     "inner_padding_top": 0, "inner_padding_bottom": 0, "inner_padding_left": 0, "inner_padding_right": 0,
                     "stack_on_mobile": false}},
 "rows": [{"data": {"styles": {"column_layout": "1-column-full-width"}},
   "columns": [{"data": {}, "blocks": [
     {"content_type": "block", "type": "image",
      "data": {"properties": {"dynamic": false, "alt_text": "<descriptive alt in the brand's language>",
                              "asset_id": "<klaviyo image id>", "href": "https://<brand domain>/...",
                              "src": "https://cdn.klaviyomail.com/company/<id>/images/<file>.jpeg"},
               "display_options": {"show_on": "all"},
               "styles": {"align": "center", "block_padding_top": 0, "block_padding_bottom": 0, "block_padding_left": 0, "block_padding_right": 0,
                          "inner_padding_top": 0, "inner_padding_bottom": 0, "inner_padding_left": 0, "inner_padding_right": 0,
                          "full_width_mobile": true, "max_width": 600}}}
   ]}]}]}
```

## Two-column row of half-width tiles
Use `"column_layout": "2-columns-equal-width"` and `"max_width": 300` on the image blocks, with
`"stack_on_mobile": false` on the section so the tiles stay side by side. Each column has its
own `blocks` list, so a column can stack several tiles (left column: tile 1 then tile 3,
right column: tile 2 then tile 4). Columns are independent, so give the shorter column
flat background at the bottom of its last piece so the two end on the same row.

## Live text block (footer or rebuilt text)
```json
{"content_type": "block", "type": "text",
 "data": {"content": "<div><p style=\"padding:0;margin:0 0 12px 0;\">...</p><p style=\"padding:0;margin:0;\">{% unsubscribe 'Label' %}  ·  {% web_view 'Label' %}</p></div>",
          "display_options": {"show_on": "all"},
          "styles": {"font_family": "Arial, Helvetica, sans-serif", "font_size": 12, "line_height": 1.5, "text_align": "center",
                     "color": "#B8B0A4", "block_background_color": "<footer bg>",
                     "block_padding_top": 6, "block_padding_bottom": 40, "block_padding_left": 60, "block_padding_right": 60}}}
```

## Inlining the saved footer
1. `get_universal_content` (id from the profile, `tool_version` "2026-10-15") returns a section definition.
2. Copy its `rows` into a new section as the last section of the template. Leave out `id`, `data_id` and `universal_id` on the copy, and do not send `universal_id` at all on create (400).
3. Check every image in the copy has an href. Give any link-less badge the fallback link.

## Editing the saved footer
`create_or_update_universal_content` with `body.data.id` set, `tool_version` "2026-10-15", and
`attributes.definition` the full section (keep the ids). It replaces the whole definition. Afterwards
repeat the same edit in the inlined copy of any template still in progress.

## Checking the result
`render_email_template` with `fields_template ["html"]` returns a very large string that gets
saved to a file. Parse that file with Python rather than reading it: count images, list distinct
hrefs, look for `unsubscribe_tag` and `web_view_tag`, and search for any text that should be gone.
