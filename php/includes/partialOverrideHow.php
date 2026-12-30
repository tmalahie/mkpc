<div id="modeoverride-how">
	<label>
		<input type="radio" name="modeoverride-how" id="modeoverride-change" value="change" onchange="selectModeOverrideHow(this.value)" />
		<span><strong id="modeoverride-change-label"></strong><br />
		<?php echo $language ? 'Keep the ones from the base track, and only add, edit or delete what you want to change.' : 'Garder ceux du circuit de base, et ajouter, modifier ou supprimer seulement ce qu\'il faut.'; ?></span>
	</label>
	<label>
		<input type="radio" name="modeoverride-how" id="modeoverride-replace" value="replace" onchange="selectModeOverrideHow(this.value)" />
		<span><strong id="modeoverride-replace-label"></strong><br />
		<?php echo $language ? 'Ignore the ones from the base track.' : 'Ignorer ceux du circuit de base.'; ?></span>
	</label>
</div>
