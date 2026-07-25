/*
 * This file is part of the ISA package.
 *
 * (c) Informatici Senza Frontiere Onlus <http://informaticisenzafrontiere.org>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

var pagename = '';
var extraspeech = '';
var desiredratio = '16:10';
var buttons_timeout;

// Web Speech API
var synth = window.speechSynthesis;
var currentUtterance = null;

function xt9_load() {
	thema_value = $('#isa_writtentext').val();
	thema_value_lastpos = thema_value.lastIndexOf(' ');
	thema_value = thema_value.substring(thema_value_lastpos);

	$('#xt9').load('./ajax_api.php?lang=' + language + '&function=xt9_query&param1=' + $.trim(thema_value),function() {initgrid();});
}

function delete_history(id) {
	$.ajax({
		url: './ajax_api.php?function=writtentext_history_delete&param1=' + $.trim(id),
		context: document.body
	});
}

function xt9_replace_word(text,spaced) {
	thema_value = $('#isa_writtentext').val();
	thema_value_lastpos = thema_value.lastIndexOf(' ');

	var addspace = " ";
	
	if (!spaced) {
		addspace = '';
	}
	
	$('#isa_writtentext').val(thema_value.substring(0,thema_value_lastpos) + " " + text + addspace).focus();
	$.ajax({
		url: './ajax_api.php?lang=' + language + '&function=xt9_hits&param1=' + $.trim(text),
		context: document.body
	});
}

function isa_write(char_to_write) {

	switch (char_to_write) {
		case 'enter':
		// speach
		break;

		case 'backspace':
		var previous_value = $('#isa_writtentext').val();
		previous_value = previous_value.substring(0,previous_value.length-1);
		$('#isa_writtentext').focus().val(previous_value);
		xt9_load();
		break;

		case 'backspaceword':
		thema_value = $.trim($('#isa_writtentext').val());
		thema_value_lastpos = thema_value.lastIndexOf(' ');
		$('#isa_writtentext').val(thema_value.substring(0,thema_value_lastpos)).focus();
		break;
		
		case 'backspaceall':
		$('#isa_writtentext').val('').focus();
		break;

		case 'browse':
        var url = $('#isa_writtentext').val();
        if ((url.indexOf("http://") == -1) || (url.indexOf("www") == -1)) {
			url = "http://" + url;
		}
		url = url.replace(" ",""); 
		$('#isa_browser').addClass('loader').attr('src', url).slideDown('slow');
		$('#back_to_isa').slideDown('slow');
		$('#container').slideUp('slow');
		break;
		
		default:
		var previous_value = $('#isa_writtentext').val();
		$('#isa_writtentext').focus().val(previous_value + char_to_write);
		xt9_load();
		break;
	}
}

function speak(text, lang) {
	// Stop any ongoing speech
	if (synth.speaking) {
		synth.cancel();
	}

	if (text === '') return;

	currentUtterance = new SpeechSynthesisUtterance(text);
	
	// Set language
	var langCode = lang || language || 'it-IT';
	if (langCode === 'it') langCode = 'it-IT';
	if (langCode === 'en') langCode = 'en-US';
	currentUtterance.lang = langCode;

	// Get available voices
	var voices = synth.getVoices();
	
	// Try to find a voice for the selected language
	var selectedVoice = voices.find(function(voice) {
		return voice.lang.indexOf(langCode.substring(0, 2)) !== -1;
	});
	
	if (selectedVoice) {
		currentUtterance.voice = selectedVoice;
	}

	// Speech settings
	currentUtterance.rate = 0.9; // Slightly slower
	currentUtterance.pitch = 1.0;
	currentUtterance.volume = 1.0;

	// Error handling
	currentUtterance.onerror = function(event) {
		console.error('Speech synthesis error:', event);
	};

	// Speak
	synth.speak(currentUtterance);
}

$(document).ready(function() {

	// Load voices (needed for some browsers)
	if (synth.onvoiceschanged !== undefined) {
		synth.onvoiceschanged = function() {
			synth.getVoices();
		};
	}

	// Create click handlers for the different tracks
	$("#wordboard_container .track").click(function(e) {
		var text = $(this).html();
		speak(text, language);
		$(this).blur();
		return false;
	});

	// Create click handlers for the different tracks
	$("#imageboard_container .track img").click(function(e) {
		var text = $(this).attr('title');
		speak(text, language);
		$(this).blur();
		return false;
	});

	// create click handler for speak button
	$("#isa_tts_button").click(function(e) {
		var text = $('#isa_writtentext').val();
		speak(text, language);
		setTimeout(function() {
			$('#isa_writtentext').focus();
		}, 1000);

		// saves writtentext history
		$.ajax({
			url: './ajax_api.php?lang=' + language + '&function=writtentext_history_write&param1=' + $.trim($('#isa_writtentext').val()),
			context: document.body
		});

		return false;
	});

	$("#button_send").click(function(e) {
		$("#hiddenframe").attr("src","http://isf-walks.sinapto.net:9090/index.html?speech=" + encodeURIComponent($('#isa_writtentext').val()));
		setTimeout(function() {
			$('#isa_writtentext').val('').focus();
		}, 1000);
		return false;
	});
	
	$('#isa_writtentext').on('keypress',function() {
		xt9_load();
	});
	
	// enable back to isa
	$('#back_to_isa').on('click',function() {
		$('#isa_browser').removeClass('loader').attr('src','about:blank').slideUp('slow');
		$('#back_to_isa').slideUp('slow');
		$('#container').slideDown('slow');
	});

	$("td.fullbutton a, td.halfbutton a, td.quarterbutton a").click(function() {
		$(this).css({
			backgroundColor:"#FF6215",
			color:"yellow"
		}).addClass('clicked');
		setTimeout(function() {
			resetbutton(0);
		}, 1000);
	});

	$("td.special a").click(function() {
		$(this).css({
			backgroundColor:"#FF6215"
		}).addClass('clickedspecial');
		setTimeout(function() {
			resetbutton(1);
		}, 1000);
	});
	
	if (pagename == 'index') {
		$(document).keydown(function (eventObj) {
			var buttonkey = getKey(eventObj);
			var buttonkeycode = getKeyCode(eventObj);
			switch (buttonkeycode) {

				case 144:
				case 49:
				extraspeech = 'Si!';
				break;

				case 106:
				case 50:
				extraspeech = 'No!';
				break;

				case 103:
				case 36:
				case 51:
				extraspeech = 'Ciao, sono felice di vederti!';
				break;

				case 104:
				case 38:
				case 52:
				extraspeech = 'Dai, raccontami  qualcosa!';
				break;

				case 105:
				case 33:
				case 53:
				extraspeech = 'Vorrei ascoltare della musica!';
				break;

				case 109:
				case 54:
				extraspeech = 'Vorrei guardare la televisione!';
				break;

				case 100:
				case 37:
				case 55:
				extraspeech = 'Ti voglio bene, sei sempre nel mio cuore!';
				break;
				
				case 101:
				case 12:
				case 56:
				extraspeech = 'Ho sete!';
				break;

				case 102:
				case 39:
				case 57:
				extraspeech = 'Ho fame!';
				break;

				case 107:
				case 48:
				extraspeech = 'Ho sonno e vorrei riposare!';
				break;

				case 97:
				case 35:
				case 81:
				extraspeech = 'Ho caldo!';
				break;

				case 98:
				case 40:
				case 87:
				extraspeech = 'Ho freddo!';
				break;

				case 99:
				case 34:
				case 69:
				extraspeech = 'Sono molto felice!';
				break;
			}

			if (extraspeech != '') {
				speak(extraspeech, language);
				extraspeech = '';
			}
		});
	}	

	// create click handler for domotic
	$("td#domotic_container table td button").on('click',function() {
		$(this).toggleClass('OFF').toggleClass('ON');
		$.ajax({
			url: './ajax_domotic.php?domotic_command=' + $(this).attr('class') + '&domotic_receiver=' + $(this).val()
		});
		return false;
	});
});

function resetbutton(param) {
	switch (param) {
		case 0:
		$('.clicked').css({
			color:"#bfe7f9",
			backgroundColor:"#033046",
		}).removeClass('clicked');
		break;
		
		case 1:
		$('.clickedspecial').css({
			backgroundColor:"#999999",
		}).removeClass('clickedspecial');
		break;
	}
}

function echair(action) {
	$.ajax({url: './ajax_echair_api.php?&function=' + action});
}

// vocal synthesis based on keyboard button pression
var isCtrl = false;
var isAltGr = false;

$(window).keydown(function(event) {
	var keydowned;

	if (window.event) {
		keydowned = window.event.keyCode;
	} else if (event) {
		keydowned = event.which;
	}

	switch (keydowned) {
		case 17:
		isCtrl = true;
		break;

		case 18:
		isAltGr = true;
		break;

		default:
		break;
	}
});

function getKeyCode(key) {
	return (key == null) ? event.keyCode : key.keyCode;
}
     
function getKey(key) {
	return String.fromCharCode(getKeyCode(key)).toLowerCase();
}