<?php
include('../includes/session.php');
if (!$id) {
	echo "Vous n'&ecirc;tes pas connect&eacute;";
	exit;
}
include('../includes/language.php');
include('../includes/initdb.php');
include('../includes/utils-date.php');
require_once('../includes/utils-cups.php');
$logTemplates = array(
    'award' => function($var) {
        global $language;
        return '<strong>{{table.mkawards(id='.$var.').'. ($language ? 'name_en':'name_fr') .'|global.ifEmpty("</strong><em>'. t('admin_logs.deleted_award') .'</em><strong>")}}</strong>';
    },
    'challenge' => function($var) {
        return '<a href="challengeTry.php?challenge='.$var.'">{{table.mkchallenges(id='.$var.').name|global.ifEmpty("'. t('common.untitled') .'")}}</a>';
    },
    'member' => function($var) {
        return '<a href="profil.php?id='.$var.'">{{table.mkjoueurs(id='.$var.').nom|global.ifNull("<em>'. t('admin_logs.deleted_account') .'</em>")}}</a>';
    },
    'topic' => function($var) {
        return '<a href="topic.php?topic='.$var.'">{{table.mktopics(id='.$var.').titre|global.ifNull("<em>'. t('admin_logs.deleted_topic') .'</em>")}}</a>';
    },
    'news' => function($var) {
        return '<a href="news.php?id='.$var.'">{{table.mknews(id='.$var.').title|global.ifNull("<em>'. t('admin_logs.deleted_news') .'</em>")}}</a>';
    }
);
$logMapping = array(
    'AChallenge' => array(
        'render' => t('admin_logs.accepted_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'LoungeMmr' => array(
        'render' => t('admin_logs.lounge_set_rating', user: $logTemplates['member']('$1')),
        'role' => 'lounge'
    ),
    'LoungePlacement' => array(
        'render' => t('admin_logs.lounge_set_placement', user: $logTemplates['member']('$1')),
        'role' => 'lounge'
    ),
    'LoungeStrikes' => array(
        'render' => t('admin_logs.lounge_set_strikes', user: $logTemplates['member']('$1')),
        'role' => 'lounge'
    ),
    'LoungeBan' => array(
        'render' => function(&$group) {
            global $logTemplates;
            if (isset($group[3]) && in_array($group[3], array('days', 'months', 'years')))
                return t('admin_logs.lounge_ban_for', user: $logTemplates['member']('$1'), amount: '$2', unit: $group[3]);
            if (isset($group[2]) && ($group[2] === 'permanent'))
                return t('admin_logs.lounge_ban_permanent', user: $logTemplates['member']('$1'));
            return t('admin_logs.lounge_ban', user: $logTemplates['member']('$1'));
        },
        'role' => 'lounge'
    ),
    'LoungeUnban' => array(
        'render' => t('admin_logs.lounge_unban', user: $logTemplates['member']('$1')),
        'role' => 'lounge'
    ),
    'LoungeRelease' => array(
        'render' => t('admin_logs.lounge_release_queue'),
        'role' => 'lounge'
    ),
    'LoungeMatchEdit' => array(
        'render' => t('admin_logs.lounge_edit_match', url: 'lounge.php?tab=leaderboard&amp;match=$1'),
        'role' => 'lounge'
    ),
    'LoungeMatchCreate' => array(
        'render' => t('admin_logs.lounge_create_match', url: 'lounge.php?tab=leaderboard&amp;match=$1'),
        'role' => 'lounge'
    ),
    'LoungeMatchDelete' => array(
        'render' => t('admin_logs.lounge_delete_match'),
        'role' => 'lounge'
    ),
    'LoungeWaive' => array(
        'render' => t('admin_logs.lounge_waive', user: $logTemplates['member']('$1'), url: 'lounge.php?tab=leaderboard&amp;match=$2'),
        'role' => 'lounge'
    ),
    'LoungeRecharge' => array(
        'render' => t('admin_logs.lounge_recharge', user: $logTemplates['member']('$1'), url: 'lounge.php?tab=leaderboard&amp;match=$2'),
        'role' => 'lounge'
    ),
    'LoungeSetting' => array(
        'render' => t('admin_logs.lounge_setting'),
        'role' => 'lounge'
    ),
    'CCircuit' => array(
        'render' => t('admin_logs.deleted_complete_track'),
        'role' => 'moderator'
    ),
    'Suppr' => array(
        'render' => function(&$group) {
            global $logTemplates;
            if (isset($group[2]))
                return t('admin_logs.deleted_message_topic') . $logTemplates['topic']('$1');
            return t('admin_logs.deleted_topic_id');
        },
        'role' => 'moderator'
    ),
    'Edit' => array(
        'render' => function(&$group) {
            global $logTemplates;
            if (isset($group[2]))
                return t('admin_logs.edited_message_topic',
                    url: 'topic.php?topic=$1&amp;message=$2',
                    topic: $logTemplates['topic']('$1'),
                );
            return t('admin_logs.edited_topic') . $logTemplates['topic']('$1');
        },
        'role' => 'moderator'
    ),
    'DChallenge' => array(
        'render' => t('admin_logs.changed_difficulty_challenge') . $logTemplates['challenge']('$1') .' {{table.mkchallenges(id=$1).difficulty|local.difficulty()}}',
        'locals' => array(
            'difficulty' => function($i) {
                if ($i === null) return '';
                require_once('../includes/challenge-consts.php');
                $difficulties = getChallengeDifficulties();
                return t('admin_logs.difficulty_to') . ' <strong>' . $difficulties[$i] .'</strong>';
            }
        ),
        'role' => 'clvalidator'
    ),
    'RChallenge' => array(
        'render' => t('admin_logs.rejected_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'Ban' => array(
        'render' => t('admin_logs.banned_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'Warn' => array(
        'render' => t('admin_logs.warned_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'Unban' => array(
        'render' => t('admin_logs.unbanned_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'IPUnban' => array(
        'render' => t('admin_logs.ip_ban_expired_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'Unwarn' => array(
        'render' => t('admin_logs.removed_warning_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'SSanction' => array(
        'render' => t('admin_logs.removed_sanction_members_infraction_log'),
        'role' => 'moderator'
    ),
    'CBan' => array(
        'render' => t('admin_logs.banned_member') . '<a href="{{table.mkclbans(id=$1).link}}">{{table.mkclbans(id=$1).username|global.ifNull("<em>'.t('admin_logs.deleted_ban').'</em>")}}</a> ' . t('admin_logs.from_challenges'),
        'role' => 'clvalidator'
    ),
    'CUnban' => array(
        'render' => t('admin_logs.unbanned_member') . '#$1 ' . t('admin_logs.from_challenges'),
        'role' => 'clvalidator'
    ),
    'SComment' => array(
        'render' => t('admin_logs.deleted_comment_track'),
        'role' => 'moderator'
    ),
    'pts' => array(
        'render' => function(&$group) {
            global $logTemplates;
            if ($group[1] < 0) {
                $group[1] = -$group[1];
                return t('admin_logs.took_pts_online_mode_vs', user: $logTemplates['member']('$2'));
            } else {
                return t('admin_logs.gave_pts_online_mode_vs', user: $logTemplates['member']('$2'));
            }
        },
        'role' => 'manager'
    ),
    'Bpts' => array(
        'render' => function(&$group) {
            global $logTemplates;
            if ($group[1] < 0) {
                $group[1] = -$group[1];
                return t('admin_logs.took_pts_online_mode_battle', user: $logTemplates['member']('$2'));
            } else {
                return t('admin_logs.gave_pts_online_mode_battle', user: $logTemplates['member']('$2'));
            }
        },
        'role' => 'manager'
    ),
    'nick' => array(
        'render' => t('admin_logs.changed_username') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'SPerso' => array(
        'render' => function(&$matches) {
            global $language;
            $ids = explode(',', $matches[1]);
            $matches[1] = implode(', #', $ids);
            $matches[2] = count($ids);
            return $language ? 'deleted {{$2|global.plural("character%s")}} #$1' : 'a supprimé {{$2|global.plural("le%s perso%s")}} #$1';
        },
        'role' => 'moderator'
    ),
    'ERecord' => array(
        'render' => t('admin_logs.renamed_time_trial_record',
             nick: '{{table.mkrecords(id=$1).name|global.ifNull("<em>' .  t('admin_logs.deleted_record') . '</em>")}}',
        ),
        'role' => 'moderator'
    ),
    'DRecord' => array(
        'render' => t('admin_logs.deleted_time_trial_record'),
        'role' => 'moderator'
    ),
    'LTopic' => array(
        'render' => t('admin_logs.locked_topic') . $logTemplates['topic']('$1'),
        'role' => 'moderator'
    ),
    'ULTopic' => array(
        'render' => t('admin_logs.unlocked_topic') . $logTemplates['topic']('$1'),
        'role' => 'moderator'
    ),
    'LComments' => array(
        'render' => function(&$groups) {
            $getCircuitData = get_circuit_data($groups[1],$groups[2]);
            $groups[4] = $getCircuitData['name'];
            $groups[5] = $getCircuitData['link'];
            $groups[6] = $getCircuitData['label'];
            $track = '<a href="$5">{{$4|global.ifEmpty("<em>'. t('common.untitled') .'</em>")}}</a>';
            return t('admin_logs.locked_comments') . $track;
        },
        'role' => 'moderator'
    ),
    'ULComments' => array(
        'render' => function(&$groups) {
            $getCircuitData = get_circuit_data($groups[1],$groups[2]);
            $groups[4] = $getCircuitData['name'];
            $groups[5] = $getCircuitData['link'];
            $groups[6] = $getCircuitData['label'];
            $track = '<a href="$5">{{$4|global.ifEmpty("<em>'. t('common.untitled') .'</em>")}}</a>';
            return t('admin_logs.unlocked_comments') . $track;
        },
        'role' => 'moderator'
    ),
    'AReport' => array(
        'render' => function(&$groups) {
            global $logTemplates;
            if ($report = mysql_fetch_array(mysql_query('SELECT link FROM `mkreports` WHERE id="'. mysql_real_escape_string($groups[1]) .'"'))) {
                $link = explode(',', $report['link']);
                $groups[2] = $link[0];
                $groups[3] = $link[1];
                return t('admin_logs.archived_report_message_topic', url: 'topic.php?topic=$2&amp;message=$3') . $logTemplates['topic']('$2');
            }
            return t('admin_logs.archived_report');
        },
        'role' => 'moderator'
    ),
    'UAReport' => array(
        'render' => function(&$groups) {
            global $logTemplates;
            if ($report = mysql_fetch_array(mysql_query('SELECT link FROM `mkreports` WHERE id="'. mysql_real_escape_string($groups[1]) .'"'))) {
                $link = explode(',', $report['link']);
                $groups[2] = $link[0];
                $groups[3] = $link[1];
                return t('admin_logs.unarchived_report_message_topic', url: 'topic.php?topic=$2&amp;message=$3') . $logTemplates['topic']('$2');
            }
            return t('admin_logs.unarchived_report');
        },
        'role' => 'moderator'
    ),
    'Cup' => array(
        'render' => t('admin_logs.deleted_cup'),
        'role' => 'moderator'
    ),
    'RNews' => array(
        'render' => t('admin_logs.rejected_news') . $logTemplates['news']('$1'),
        'role' => 'publisher'
    ),
    'ANews' => array(
        'render' => t('admin_logs.accepted_news') . $logTemplates['news']('$1'),
        'role' => 'publisher'
    ),
    'EComment' => array(
        'render' => function(&$groups) {
            if ($comment = mysql_fetch_array(mysql_query('SELECT auteur,type,circuit FROM `mkcomments` WHERE id="'. mysql_real_escape_string($groups[1]) .'"'))) {
                $groups[3] = $comment['auteur'];
                $getCircuitData = get_circuit_data($comment['type'],$comment['circuit']);
                $groups[4] = $getCircuitData['name'];
                $groups[5] = $getCircuitData['link'];
                $groups[6] = $getCircuitData['label'];
            }
            $member = '<a href="profil.php?id={{$3}}">{{$3|global.join("mkjoueurs", "id", "nom")|global.ifNull("<em>'. t('admin_logs.deleted_account') .'</em>")}}</a>';
            $track = '<a href="$5">{{$4|global.ifNull("<em>'. t('admin_logs.deleted_track') .'</em>")}}</a>';
            return t('admin_logs.updated_comment', member: $member) . $track;
        },
        'role' => 'moderator'
    ),
    'DRating' => array(
        'render' => function(&$groups) {
            $getCircuitData = get_circuit_data($groups[1],$groups[2]);
            $groups[4] = $getCircuitData['name'];
            $groups[5] = $getCircuitData['link'];
            $groups[6] = $getCircuitData['label'];
            $track = '<a href="$5">{{$4|global.ifNull("<em>'. t('admin_logs.deleted_circuit') .'</em>")}}</a>';
            return t('admin_logs.deleted_rating'). $track;
        },
        'role' => 'moderator'
    ),
    'SCircuit' => array(
        'render' => t('admin_logs.deleted_quick_circuit'),
        'role' => 'moderator'
    ),
    'SArene' => array(
        'render' => t('admin_logs.deleted_quick_arena'),
        'role' => 'moderator'
    ),
    'CArene' => array(
        'render' => t('admin_logs.deleted_complete_arena'),
        'role' => 'moderator'
    ),
    'SNews' => array(
        'render' => t('admin_logs.deleted_news_id'),
        'role' => 'publisher'
    ),
    'ENews' => array(
        'render' => t('admin_logs.updated_news') . $logTemplates['news']('$1'),
        'role' => 'publisher'
    ),
    'CAwarded' => array(
        'render' => t('admin_logs.awarded_title', award_title: $logTemplates['award']('$2'), awardee: $logTemplates['member']('$1')),
        'role' => 'organizer'
    ),
    'EAwarded' => array(
        'render' => t('admin_logs.updated_message_award_member', award: $logTemplates['member']('$1'), member: $logTemplates['member']('$1')),
        'role' => 'organizer'
    ),
    'SAwarded' => array(
        'render' => t('admin_logs.removed_award_member', award: $logTemplates['award']('$2'), member: $logTemplates['member']('$1')),
        'role' => 'organizer'
    ),
    'SPicture' => array(
        'render' =>  t('admin_logs.deleted_avatar') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'UAChallenge' => array(
        'render' => t('admin_logs.reverted_validation_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'URChallenge' => array(
        'render' => t('admin_logs.reverted_rejection_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'CChallenge' => array(
        'render' => t('admin_logs.revalidated_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'ENewscom' => array(
        'render' => t('admin_logs.updated_comment_news',
             news_url : 'news.php?id={{table.mknewscoms(id=$1).news}}',
             news: '{{table.mknewscoms(id=$1).news|global.join("mknews","id","title")|global.ifNull("<em>' .  t('admin_logs.deleted_news') . '</em>")}}',
        ),
        'role' => 'moderator'
    ),
    'DNewscom' => array(
        'render' => t('admin_logs.deleted_comment_news'),
        'role' => 'moderator'
    ),
    'Mute' => array(
        'render' => ($language ? 'muted member ' : 'a muté le membre ') . $logTemplates['member']('$1') . ($language ? ' for {{$2|global.plural("%n minute%s")}}' : ' pendant {{$2|global.plural("%n minute%s")}}'),
        'role' => 'moderator'
    ),
    'Unmute' => array(
        'render' => t('admin_logs.unmuted_member') . $logTemplates['member']('$1'),
        'role' => 'moderator'
    ),
    'Blacklist' => array(
        'render' => t('admin_logs.word_added') . '<strong>{{table.mkbadwords(id=$1).word|global.ifNull("</strong>'. t('admin_logs.a_word') .'<strong>")}}</strong>' . t('admin_logs.to_forbidden_words'),
        'role' => 'moderator'
    ),
    'BlacklistEdit' => array(
        'render' => t('admin_logs.word_edited') . '<strong>{{table.mkbadwords(id=$1).word|global.ifNull("</strong>'. t('admin_logs.a_word') .'<strong>")}}</strong>' . t('admin_logs.in_forbidden_words'),
        'role' => 'moderator'
    ),
    'Unblacklist' => array(
        'render' => t('admin_logs.removed_word_list_forbidden_words'),
        'role' => 'moderator'
    ),
    'NBlacklist' => array(
        'render' => t('admin_logs.word_added') . '<strong>{{table.mkbadnicks(id=$1).word|global.ifNull("</strong>'. t('admin_logs.a_word') .'<strong>")}}</strong>' . t('admin_logs.to_forbidden_usernames'),
        'role' => 'moderator'
    ),
    'NBlacklistEdit' => array(
        'render' => t('admin_logs.word_edited') . '<strong>{{table.mkbadnicks(id=$1).word|global.ifNull("</strong>'. t('admin_logs.a_word') .'<strong>")}}</strong>' . t('admin_logs.in_forbidden_usernames'),
        'role' => 'moderator'
    ),
    'NUnblacklist' => array(
        'render' => t('admin_logs.removed_word_list_forbidden_usernames'),
        'role' => 'moderator'
    ),
    'Whitelist' => array(
        'render' => t('admin_logs.word_added') . '<strong>{{table.mkgoodwords(id=$1).word|global.ifNull("</strong>'. t('admin_logs.a_word') .'<strong>")}}</strong>' . t('admin_logs.to_allowed_words'),
        'role' => 'moderator'
    ),
    'Unwhitelist' => array(
        'render' => t('admin_logs.removed_word_list_allowed_words'),
        'role' => 'moderator'
    ),
    'MCup' => array(
        'render' => t('admin_logs.deleted_multicup'),
        'role' => 'moderator'
    ),
    'Profile' => array(
        'render' => t('admin_logs.updated_profile', member: $logTemplates['member']('$1')),
        'role' => 'moderator'
    ),
    'RPwd' => array(
        'render' => t('admin_logs.reset_password', member: $logTemplates['member']('$1')),
        'role' => 'moderator'
    ),
    'Flag' => array(
        'render' => t('admin_logs.updated_country',
             member: $logTemplates['member']('$1'),
             new_country: '{{table.mkcountries(code=$2).name_en|global.ifNull($2)}}',
        ),
        'role' => 'moderator'
    ),
    'EChallenge' => array(
        'render' => t('admin_logs.updated_challenge') . $logTemplates['challenge']('$1'),
        'role' => 'clvalidator'
    ),
    'CAward' => array(
        'render' => t('admin_logs.created_award') . $logTemplates['award']('$1'),
        'role' => 'organizer'
    ),
    'EAward' => array(
        'render' => t('admin_logs.updated_award') . $logTemplates['award']('$1'),
        'role' => 'organizer'
    ),
    'SAward' => array(
        'render' => t('admin_logs.deleted_award_id'),
        'role' => 'organizer'
    ),
    'LNews' => array(
        'render' => t('admin_logs.locked_comments_news') . $logTemplates['news']('$1'),
        'role' => 'moderator'
    ),
    'ULNews' => array(
        'render' => t('admin_logs.unlocked_comments_news') . $logTemplates['news']('$1'),
        'role' => 'moderator'
    ),
    'Role' => array(
        'render' => t('admin_logs.gave_role',
            role: '{{$2|local.roleName()}}',
            member: $logTemplates['member']('$1'),
        ),
        'locals' => array(
            'roleName' => 'roleNameOrKey'
        ),
        'role' => 'admin'
    ),
    'Unrole' => array(
        'render' => t('admin_logs.removed_role',
            role: '{{$2|local.roleName()}}',
            member: $logTemplates['member']('$1'),
        ),
        'locals' => array(
            'roleName' => 'roleNameOrKey'
        ),
        'role' => 'admin'
    )
);
function roleNameOrKey($role) {
    $roleNames = getRoleNames();
    return isset($roleNames[$role]) ? $roleNames[$role] : $role;
}
$logGlobals = array(
    'ifEmpty' => function($res, $fallback) {
        return empty($res) ? $fallback : $res;
    },
    'ifNull' => function($res, $fallback) {
        return ($res === null) ? $fallback : $res;
    },
    'plural' => function($nb, $text, $pluralText=null) {
        if ($pluralText === null)
            $pluralText = str_replace('%s', 's', $text);
        $text = str_replace('%s', '', $text);
        $res = ($nb >= 2) ? $pluralText : $text;
        $res = str_replace('%n', $nb, $res);
        return $res;
    },
    'join' => function($value, $table, $col, $field) {
        if (!preg_match('#^\w+$#', $table) || !preg_match('#^\w+$#', $col) || !preg_match('#^\w+$#', $field))
            return null;
        if ($value !== null)
            $value = mysql_real_escape_string($value);
        if ($getRow = mysql_fetch_array(mysql_query('SELECT '.$field.' FROM `'.$table.'` WHERE '. mysql_real_escape_string($col) .'="'. $value .'"'))) {
            $res = $getRow[$field];
            if ($res !== null)
                return htmlspecialchars($res);
        }
        return null;
    }
);
require_once('../includes/getRights.php');
$availableLogs = array();
if (isset($_GET['role'])) {
    $roleFilter = $_GET['role'];
    if (hasRight($roleFilter)) {
        foreach ($logMapping as $key => $log) {
            if ($log['role'] === $roleFilter)
                $availableLogs[] = $key;
        }
    }
}
else {
    foreach ($logMapping as $key => $log) {
        if (hasRight($log['role']))
            $availableLogs[] = $key;
    }
}
if (empty($availableLogs)) {
    echo 'Access denied';
    exit;
}
function format_log($log) {
    global $logMapping;
    $logArgs = explode(' ', $log);
    $logType = $logArgs[0];
    if (!isset($logMapping[$logType])) return $log;
    $pattern = get_log_pattern($logType, $logArgs);
    return format_log_pattern($pattern, $logArgs);
}
function get_log_pattern($logType, &$logArgs) {
    global $logMapping;
    $renderFn = $logMapping[$logType]['render'];
    switch (gettype($renderFn)) {
    case 'object':
        return $renderFn($logArgs);
    default:
        return $renderFn;
    }
}
function format_log_placeholder($logType) {
    $logArgs = array($logType, '0', '0', '0');
    $res = get_log_pattern($logType, $logArgs);
    $res = preg_replace_callback('#\{\{\$\d+\|global\.plural\("(.+?)"(?:,".+?")?\)\}\}#', function($matches) {
        global $logGlobals;
        $res = str_replace('%n', '•', $matches[1]);
        return $logGlobals['plural'](2, $res);
    }, $res);
    $res = preg_replace('#\{\{.+?\}\}#', '•', $res);
    $res = preg_replace('#\#?\$\d+#', '•', $res);
    $res = strip_tags($res);
    $res = str_replace('• •', '•', $res);
    return $res;
}
function preprocess_pattern($pattern, $logArgs) {
    $offset = 0;
    $res = '';
    while (true) {
        $bracesPos = strpos($pattern, '{{', $offset);
        if ($bracesPos === false)
            $patternPart = substr($pattern, $offset);
        else
            $patternPart = substr($pattern, $offset, $bracesPos-$offset);
        $patternPart = preg_replace_callback('#\$(\d)#', function($matches) use ($logArgs) {
            return str_replace(array('{', '}'), array('&#123;', '&#125;'), evaluate_group($logArgs[$matches[1]]));
        }, $patternPart);
        $res .= $patternPart;
        if ($bracesPos === false) break;
        $offset = strpos($pattern, '}}', $bracesPos);
        if ($offset === false) {
            $res .= substr($pattern, $bracesPos);
            break;
        }
        $res .= substr($pattern, $bracesPos, $offset-$bracesPos);
    }
    return $res;
}
function format_log_pattern($pattern, $logArgs) {
    $pattern = preprocess_pattern($pattern, $logArgs);
    $pattern = preg_replace_callback('#\{\{(.+?)\}\}#', function($matches) use ($logArgs) {
        global $logMapping, $logGlobals;
        $logType = $logArgs[0];
        $expr = $matches[1];
        $exprParts = explode('|', $expr);
        $res = '';
        foreach ($exprParts as $exprPart) {
            $exprArgs = explode('.', $exprPart);
            $exprType = $exprArgs[0];
            switch ($exprType) {
            case 'table':
                if (preg_match('#^(\w+?)\((\w+?)=(.+)\)$#', $exprArgs[1], $query)) {
                    $table = $query[1];
                    $col = $query[2];
                    $value = evaluate_expr($query[3], $logArgs);
                    $field = $exprArgs[2];
                    $res = $logGlobals['join']($value, $table, $col, $field);
                }
                break;
            case 'global':
            case 'local':
                if (preg_match('#^(\w+?)\((.*?)\)$#', $exprArgs[1], $fnParts)) {
                    $fnName = $fnParts[1];
                    $fnArgs = explode(',', $fnParts[2]);
                    foreach ($fnArgs as &$fnArg)
                        $fnArg = evaluate_expr($fnArg, $logArgs);
                    unset($fnArg);
                    switch ($exprType) {
                    case 'global':
                        $fn = $logGlobals[$fnName];
                        break;
                    case 'local':
                        $fn = $logMapping[$logType]['locals'][$fnName];
                        break;
                    }
                    array_unshift($fnArgs, $res);
                    $res = call_user_func_array($fn, $fnArgs);
                }
                break;
            default:
                $res = evaluate_expr($exprType, $logArgs);
            }
        }
        return $res;
    }, $pattern);
    return $pattern;
}
function evaluate_expr($expr, $logArgs) {
    if (preg_match('#^\$(\d+)$#', $expr, $matches))
        return evaluate_group($logArgs[$matches[1]]);
    return json_decode($expr);
}
function evaluate_group(&$group) {
    if ($group === null) return $group;
    return htmlspecialchars($group);
}
function format_log_snapshot($snapshot) {
    if (empty($snapshot)) return '';
    $data = json_decode($snapshot, true);
    if ($data === null) return '';
    $logFormatted = json_encode($data, JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES);
    $logFormatted = preg_replace('/^(  +?)\\1(?=[^ ])/m', '$1', $logFormatted);
    $logFormatted = substr($logFormatted, 1, -1);
    return '<details class="log-snapshot"><summary>'. t('admin_logs.view_details') .'</summary><pre>'
        . htmlspecialchars($logFormatted)
        .'</pre></details>';
}
function get_circuit_data($type, $id) {
    global $language;
    $res = array(
        'name' => null,
        'label' => null,
        'link' => null
    );
    if (empty($type))
        return $res;
    if ($getCircuit = fetchCreationData($type, $id)) {
        $res['name'] = $getCircuit['name'];
        switch ($type) {
            case 'mkcircuits':
                $res['link'] = ($getCircuit['type'] ? 'arena':'circuit') .'.php?id='. $getCircuit['id'];
                if ($getCircuit['type'])
                    $res['label'] = t('common.arena');
                else
                    $res['label'] = t('common.circuit');
                break;
            case 'circuits':
                $res['link'] = 'map.php?i='. $getCircuit['ID'];
                $res['label'] = t('common.circuit');
                break;
            case 'arenes':
                $res['link'] = 'battle.php?i='. $getCircuit['ID'];
                $res['label'] = t('common.arena');
                break;
            case 'mkcups':
                $res['link'] = getCupPage($getCircuit['mode']) .'.php?cid='. $getCircuit['id'];
                $res['label'] = t('common.cup');
                break;
            case 'mkmcups':
                $res['link'] = getCupPage($getCircuit['mode']) .'.php?mid='. $getCircuit['id'];
                $res['label'] = t('common.multicup');
                break;
        }
    }
    return $res;
}
?>
<!DOCTYPE html>
<html lang="<?= $locale ?>">
<head>
<title><?= t('admin_logs.admin_logs') ?> - Mario Kart PC</title>
<?php
include('../includes/heads.php');
?>
<link rel="stylesheet" type="text/css" href="styles/classement.css?reload=2" />
<?php
include('../includes/o_online.php');
?>
<style type="text/css">
main table {
    font-weight: normal;
    word-break: break-word;
}
main table a {
    font-weight: bold;
    color: #f60;
}
main table a:hover {
    color: #f80;
}

table a.profile {
	color: #820;
}
table a.profile:hover {
	color: #B50;
}

#log {
    width: 400px;
}
#admin-filter {
	line-height: 1.5em;
	text-align: center;
	margin: 0 auto;
}

#log-type {
    width: 250px;
}
.log-snapshot summary {
    cursor: pointer;
    font-size: 0.85em;
    font-weight: bold;
    color: #060;
    margin-top: 6px;
}
.log-snapshot pre {
    font-weight: normal;
    text-align: left;
    max-height: 400px;
    max-width: 392px;
    overflow: auto;
    margin: 4px 0;
}
</style>
</head>
<body>
<?php
include('../includes/header.php');
$page = 'forum';
include('../includes/menu.php');
?>
<main>
	<h1><?= t('admin_logs.admin_logs') ?></h1>
    <?php
    if (!isset($_GET['role'])) {
        echo '<p>';
        echo t('admin_logs.this_page_shows_history_all');
        echo '</p>';
    }
    ?>
	<form method="get" action="admin-logs.php">
        <blockquote>
            <p id="admin-filter">
                <label for="log-type">
                    <strong><?= t('admin_logs.log_type') ?></strong>
                </label><?php echo $language ? ':':' :'; ?>
                <select name="type" id="log-type" onchange="this.form.submit()">
                    <option value=""><?= t('admin_logs.select') ?>...</option>
                    <?php
                    $selectedLog = isset($_GET['type']) ? $_GET['type'] : null;
                    foreach ($availableLogs as $availableLog) {
                        echo '<option value="'. $availableLog .'"'. ($selectedLog === $availableLog ? ' selected="selected"' : '') .'>'. format_log_placeholder($availableLog) .'</option>';
                    }
                    ?>
                </select>
                <?php
                if (isset($_GET['role']))
                    echo '<input type="hidden" name="role" value="'. htmlspecialchars($_GET['role']) .'" />';
                ?>
                <input type="submit" value="<?= t('admin_logs.filter') ?>" class="action_button" />
            </p>
        </blockquote>
	</form>
    <table>
        <tr id="titres">
        <td>Date</td>
        <td id="log">Log</td>
        </tr>
    <?php
    $RES_PER_PAGE = 50;
    $page = isset($_GET['page']) ? intval($_GET['page']) : 1;
    $wheres = array();
    if (empty($_GET['type'])) {
        $availableLogWhere = array();
        foreach ($availableLogs as $availableLog)
            $availableLogWhere[] = "l.log LIKE '$availableLog %'";
    }
    else {
        $logFilter = $_GET['type'];
        if (in_array($logFilter, $availableLogs))
            $availableLogWhere[] = "l.log LIKE '$logFilter %'";
        else
            $availableLogWhere[] = '0';
    }
    $wheres[] = '(' . implode(' OR ', $availableLogWhere) .')';
    if (isset($_GET['id']))
        $wheres[] = ' l.id="'. $_GET['id'] .'"';
    $where = implode(' AND ', $wheres);
    $getLogs = mysql_query('SELECT l.id,l.auteur,l.date,l.log,j.nom,s.data AS snapshot FROM mklogs l LEFT JOIN mkjoueurs j ON l.auteur=j.id LEFT JOIN mklogsnapshots s ON s.log=l.id WHERE '. $where .' ORDER BY l.id DESC LIMIT '. (($page-1)*$RES_PER_PAGE) .','.$RES_PER_PAGE);
    $logCount = mysql_fetch_array(mysql_query('SELECT COUNT(*) AS nb FROM mklogs l WHERE '. $where));
    while ($log = mysql_fetch_array($getLogs)) {
        ?>
        <tr>
        <td><?php echo to_local_tz($log['date']); ?></td>
        <td><?php
            if ($log['nom'])
                echo '<a class="profile" href="profil.php?id='.$log['auteur'].'">'.$log['nom'].'</a>';
            elseif ($log['auteur'] === 0)
                echo '<em>MKPC</em>';
            else
                echo '<em>'. t('admin_logs.deleted_account') . '</em>';
            echo ' ';
            echo format_log($log['log']);
            echo format_log_snapshot($log['snapshot']); ?></td>
        </tr>
        <?php
    }
    ?>
    <tr><td colspan="4" id="page"><strong><?php echo $language ? 'Page:':'Page :'; ?> </strong> 
    <?php
    $get = $_GET;
    function pageLink($page, $isCurrent) {
        global $get;
        $get['page'] = $page;
        echo ($isCurrent ? '<span>'.$page.'</span>' : '<a href="?'. http_build_query($get) .'">'.$page.'</a>').'&nbsp; ';
    }
    $limit = ceil($logCount['nb']/$RES_PER_PAGE);
    require_once('../includes/utils-paging.php');
    $allPages = makePaging($page,$limit);
    foreach ($allPages as $i=>$block) {
        if ($i)
            echo '...&nbsp; ';
        foreach ($block as $p)
            pageLink($p, $p==$page);
    }
    ?>
    </td></tr>
    </table>
	<p><a href="forum.php"><?= t('common.back_forum') ?></a><br />
	<a href="index.php"><?= t('common.back_mario_kart_pc') ?></a></p>
</main>
<?php
include('../includes/footer.php');
mysql_close();
?>
</body>
</html>
