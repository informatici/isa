<!-- domotic.php -->
<?php
require_once __DIR__ . '/../app/bootstrap.php';
require_once __DIR__ . '/../app/functions.php';
?>
<!DOCTYPE html>
<html lang="it-IT" xmlns="http://www.w3.org/1999/xhtml">
<head>
    <title>.:: I Speak Again by ISF ::.</title>
    <meta charset="utf-8">
    <link type="text/css" href="css/reset.css" rel="stylesheet" />
    <script type="text/javascript" src="scripts/jquery.min.js"></script>
    <script type="text/javascript" src="scripts/grid.js"></script>
    <script type="text/javascript">
        var language = "<?php echo $language; ?>";
		var ttse = 'webspeech';
    </script>

    <script type="text/javascript" src="scripts/utils.js"></script>
    <link type="text/css" href="css/general.css" rel="stylesheet" />
	<?php if ($eyetracking) {echo "<link type='text/css' href='css/eyetracking.css' rel='stylesheet' />";} ?>
</head>
<body>
<div id="isa_recognition">thisisisaispeakagainbyisfdonotremove</div>
<table id="container">
	<tr>
		<td id="menu_container">
			<?php include __DIR__ . '/../app/menu.php'; ?>
		</td>
	</tr>
	<tr>
		<td id="domotic_container">
			<table>
			<?php for ($j=0; $j<3; $j++) {
				echo "<tr>";
					for ($i=1; $i<4; $i++) {
						$disabled = '';
						if ($domotic_switch[$j][$i]) {$disabled = ' disabled';}
						echo "<td class='domo_switch " . $disabled . "'><button class='OFF' value='" . ($i+(3*$j)) . "'><span>" . ($i+(3*$j)) . "</span></button></td>";
					}
				echo "</tr>";			
			} ?>
			</table>
		</td>
	</tr>
</table>
</body>
</html>
