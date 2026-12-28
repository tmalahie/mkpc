<?php // Whether an override changes some shapes of the track or replaces them all. See renderPartialOptions() in editor.js ?>
<div id="partial-options">
	<div id="partial-how">
		<strong id="partial-title"></strong>
		<button type="button" id="partial-menu-button" onclick="togglePartialMenu()" aria-haspopup="menu" aria-expanded="false" title="<?php echo $language ? 'Change how this override works' : 'Changer le fonctionnement du modificateur'; ?>">
			<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M4 20l1-5L16 4l4 4L9 19z M13 7l4 4"/></svg>
		</button>
		<div id="partial-menu" role="menu">
			<button type="button" role="menuitemradio" id="partial-choice-change" onclick="setPartialMode(true)"></button>
			<button type="button" role="menuitemradio" id="partial-choice-replace" onclick="setPartialMode(false)"></button>
		</div>
	</div>
	<div id="partial-changes">
		<div id="partial-counts">
			<div id="partial-count-none"><?php echo $language ? 'No changes yet' : 'Aucune modification'; ?></div>
			<div id="partial-count-added"><span></span> <?php echo $language ? 'added' : 'ajout'; ?></div>
			<div id="partial-count-edited"><span></span> <?php echo $language ? 'edited' : 'modif.'; ?></div>
			<div id="partial-count-removed"><span></span> <?php echo $language ? 'deleted' : 'suppr.'; ?></div>
		</div>
		<label><input type="checkbox" id="partial-preview" onchange="previewPartialResult(this.checked)" /> <?php echo $language ? 'Preview result' : 'Voir le résultat'; ?></label>
		<div id="partial-hidden-base"><?php echo $language
			? 'A previous lap replaces everything here: only what you add will apply.'
			: 'Un tour précédent remplace tout ici : seuls vos ajouts s\'appliqueront.'; ?></div>
	</div>
	<svg id="partial-defs" width="0" height="0"><defs><pattern id="partial-removed-fill" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0H8V8H0z" fill="#e04050" fill-opacity="0.18"/><path d="M0 0H3V8H0z" fill="#d02040" fill-opacity="0.75"/></pattern></defs></svg>
</div>
