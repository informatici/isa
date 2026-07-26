<?php
/*
 * This file is part of the ISA package.
 *
 * (c) Informatici Senza Frontiere Onlus <http://informaticisenzafrontiere.org>
 *
 * For the full copyright and license information, please view the LICENSE
 * file that was distributed with this source code.
 */

require_once __DIR__ . '/../app/bootstrap.php';
require_once __DIR__ . '/../app/functions.php';

switch ($_GET['function']) {

    case 'xt9_query':

        if (isset($_GET['param1']) && ($_GET['param1'] != '')) {

            $output_html = '';
            $output_html_array = array();
            $next_letter = array();
            $next_letter_html = '';
            $total_words = 8;

            $partial_word = trim(strtolower($_GET['param1']));
            $partial_word_length = strlen($partial_word);

            try {
                // Query principale
                $query = "SELECT DISTINCT * FROM xt9_dictionary_" . $language . " 
                          WHERE LOWER(word) LIKE :partial_word 
                          ORDER BY hits DESC, word ASC;";

                $stmt = $db_connection->prepare($query);
                $stmt->execute([':partial_word' => $partial_word . '%']);
                $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
                $rows_number = count($rows);

                foreach ($rows as $linea) {
                    if (strlen($linea['word']) > 1) {
                        $next_letter[] = substr($linea['word'], $partial_word_length, 1);
                        $output_html_array[] = '<input type="button" class="xt9_word" value="' 
                            . htmlspecialchars($linea['word'], ENT_QUOTES) 
                            . '" onclick="xt9_replace_word(this.value,true);" />';
                    }
                }

                // Query aggiuntiva se necessario
                if (($rows_number < $total_words) && ($partial_word_length > 1)) {

                    $query2 = "SELECT DISTINCT * FROM xt9_dictionary_" . $language . " WHERE ";
                    $letters = str_split($partial_word);
                    $like_clauses = [];

                    for ($i = 1; $i < count($letters); $i++) {
                        $like_clauses[] = "word LIKE '" . str_replace($letters[$i], "_", $partial_word) . "%'";
                        if ($i == (count($letters) - 1)) {
                            $like_clauses[] = "word LIKE '" . str_replace($letters[$i], "%", $partial_word) . "'";
                        }
                    }

                    $query2 .= implode(' OR ', $like_clauses);
                    $query2 .= " ORDER BY hits DESC, LENGTH(word) ASC, word ASC LIMIT " . ($total_words - $rows_number);

                    $stmt2 = $db_connection->query($query2);
                    $rows2 = $stmt2->fetchAll(PDO::FETCH_ASSOC);
                    $rows_number2 = count($rows2);

                    foreach ($rows2 as $linea) {
                        if (strlen($linea['word']) > 1) {
                            $output_html_array[] = '<input type="button" class="xt9_word" value="' 
                                . htmlspecialchars($linea['word'], ENT_QUOTES) 
                                . '" onclick="xt9_replace_word(this.value,true);" />';
                        }
                    }

                    $rows_number += $rows_number2; // Aggiorna il totale delle righe
                }

                // Costruisci HTML finale
                for ($i = 0; $i < $total_words; $i++) {
                    if (isset($output_html_array[$i])) {
                        $output_html .= $output_html_array[$i];
                    }
                }

                $next_letter_min = array_unique($next_letter);
                sort($next_letter_min);

                $next_letter_html = '<script>';
                $next_letter_html .= 'var next_letter = new Array();';
                for ($i = 0; $i < count($next_letter_min); $i++) {
                    $next_letter_html .= "next_letter[" . $i . "] = '" . $next_letter_min[$i] . "';";
                }
                $next_letter_html .= '</script>';

                echo $output_html . $next_letter_html;

            } catch (PDOException $e) {
                $esito = $e->getMessage();
            }
        }
        break;

    case 'xt9_hits':
        if (isset($_GET['param1']) && ($_GET['param1'] != '')) {
            $query = "UPDATE xt9_dictionary_" . $language . " SET hits = hits+1 WHERE word = :word;";
            $stmt = $db_connection->prepare($query);
            $stmt->execute([':word' => trim($_GET['param1'])]);
        }
        break;

    case 'writtentext_history_write':
        if (isset($_GET['param1']) && ($_GET['param1'] != '')) {
            $query = "INSERT INTO writtentext_history (text,type,language) VALUES (:text,'spoken',:lang);";
            $stmt = $db_connection->prepare($query);
            $stmt->execute([':text' => trim($_GET['param1']), ':lang' => $_GET['lang']]);
        }
        break;

    case 'writtentext_history_delete':
        if (isset($_GET['param1']) && ($_GET['param1'] != '')) {
            $query = "DELETE FROM writtentext_history WHERE id = :id;";
            $stmt = $db_connection->prepare($query);
            $stmt->execute([':id' => trim($_GET['param1'])]);
        }
        break;

    case 'writtentext_history_read':
        $query = "SELECT * FROM writtentext_history WHERE type = 'spoken';";
        $stmt = $db_connection->query($query);
        $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);

        foreach ($rows as $linea) {
            echo '<input type="text" class="xt9_word" value="' . htmlspecialchars($linea['text'], ENT_QUOTES) . '" onclick="xt9_replace_word(this.value,true);" />';
            echo '<input type="button" value="Delete" onclick="delete_history(' . $linea['id'] . ');" />';
        }
        break;

}
?>
