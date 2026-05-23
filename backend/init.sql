-- Create database if not exists
CREATE DATABASE IF NOT EXISTS `family_todo_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `family_todo_db`;

-- 销毁旧表 (必须按照被依赖关系反向销毁)
DROP TABLE IF EXISTS `evidence_files`;
DROP TABLE IF EXISTS `tasks`;
DROP TABLE IF EXISTS `family_members`;

-- 1. 家庭成员表
CREATE TABLE `family_members` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '成员ID，前端可用作登录的 User ID',
  `display_name` VARCHAR(64) NOT NULL COMMENT '家庭内称呼（如“唐宁”、“周勉”）',
  `role` VARCHAR(32) NOT NULL COMMENT '系统角色：coordinator(主协调人)/helper(协助者)/partner(伴侣)/elder(老人)/viewer(观察者)',
  `mock_login_token` VARCHAR(64) NOT NULL UNIQUE COMMENT 'MVP 免密登录 Token，前端放在 Request Header [x-token] 中',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='家庭成员表';

-- 2. 待办任务表
CREATE TABLE `tasks` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '任务唯一标识',
  `title` VARCHAR(128) NOT NULL COMMENT '任务精炼标题（由 LLM 提取）',
  `description` TEXT COMMENT '任务的具体要求或原始语境描述',
  `creator_id` BIGINT NOT NULL COMMENT '任务创建者 ID',
  `member_id` BIGINT COMMENT '当前被指派/负责该任务的成员 ID，可为空（等待接住状态）',
  `deadline_at` DATETIME COMMENT '截止时间（由 LLM 提取）',
  `status` VARCHAR(32) NOT NULL DEFAULT 'pending_accept' COMMENT '流转状态：pending_accept(待接住)/accepted(已接住)/in_progress(执行中)/completed(已完成)',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  CONSTRAINT `fk_tasks_creator` FOREIGN KEY (`creator_id`) REFERENCES `family_members` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tasks_member` FOREIGN KEY (`member_id`) REFERENCES `family_members` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='家庭待办任务表';

-- 3. 任务完成证据表
CREATE TABLE `evidence_files` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '唯一标识',
  `task_id` BIGINT NOT NULL COMMENT '关联的任务 ID',
  `uploader_member_id` BIGINT NOT NULL COMMENT '上传凭证的成员 ID',
  `file_url` VARCHAR(512) NOT NULL COMMENT '上传到后端后返回的真实图片相对链接',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  CONSTRAINT `fk_evidence_task` FOREIGN KEY (`task_id`) REFERENCES `tasks` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_evidence_uploader` FOREIGN KEY (`uploader_member_id`) REFERENCES `family_members` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='任务完成证据图片表';

-- ==========================================
-- 初始化 Mock 家庭成员数据（对应故事剧本角色）
-- ==========================================
INSERT INTO `family_members` (`id`, `display_name`, `role`, `mock_login_token`) VALUES
(1, '唐宁', 'coordinator', 'token_tangning'),
(2, '唐母', 'elder', 'token_tangmu'),
(3, '唐弟', 'helper', 'token_tangdi'),
(4, '周勉', 'partner', 'token_zhoumian');

-- ==========================================
-- 预置的测试待办数据
-- ==========================================
INSERT INTO `tasks` (`id`, `title`, `description`, `creator_id`, `member_id`, `deadline_at`, `status`) VALUES
(1, '拍照确认爸爸药盒剩余量', '麻烦去药箱旁边拍一下爸爸的降压药还剩多少，我好确认要不要重新配药。', 1, 3, DATE_ADD(NOW(), INTERVAL 1 DAY), 'pending_accept'),
(2, '确认周一陪爸爸复诊', '周一上午我有个会，能不能调休陪爸爸去趟医院复诊？', 1, 4, DATE_ADD(NOW(), INTERVAL 2 DAY), 'pending_accept'),
(3, '买点低糖水果', '家里没水果了，下班顺路带点低糖的，比如柚子或者苹果。', 2, 1, DATE_ADD(NOW(), INTERVAL 5 HOUR), 'accepted'),
(4, '修一下厨房的水龙头', '水龙头一直漏水，周末找时间修一下或者找个师傅来看看。', 1, 4, DATE_ADD(NOW(), INTERVAL 3 DAY), 'accepted'),
(5, '去医院拿化验单', '上周的血液化验单出了，抽空去门诊大厅的自助机打印一下带回来。', 1, 3, DATE_ADD(NOW(), INTERVAL 1 DAY), 'in_progress'),
(6, '提醒爸爸测血压', '今天下午让爸爸把血压测一下并记录下来。', 1, 2, DATE_SUB(NOW(), INTERVAL 1 DAY), 'completed'),
(7, '缴纳本月水电气费', '上个月的账单出了，记得今天在手机上把水电气费交一下。', 1, 4, DATE_ADD(NOW(), INTERVAL 12 HOUR), 'pending_accept'),
(8, '去居委会登记老年体检', '居委会通知开始登记明年的老年人免费体检了，记得带上户口本去一趟。', 2, 3, DATE_ADD(NOW(), INTERVAL 3 DAY), 'pending_accept'),
(9, '清理冰箱过期食物', '冰箱里有些很久没吃的东西可能坏了，趁周末大扫除清理一下。', 4, 1, DATE_ADD(NOW(), INTERVAL 2 DAY), 'accepted'),
(10, '取快递（制氧机滤网）', '给爷爷买的制氧机滤网到了，在小区南门的丰巢柜，下班顺手拿一下。', 1, 4, DATE_SUB(NOW(), INTERVAL 2 HOUR), 'pending_accept'),
(11, '预约口腔科看牙', '妈说牙齿有点疼，帮她在公众号上预约一下市医院的口腔科。', 1, 3, DATE_ADD(NOW(), INTERVAL 5 DAY), 'accepted'),
(12, '买护工推荐的防褥疮垫', '李阿姨推荐了一个牌子的防褥疮垫，我发你链接了，记得今天下单。', 1, 4, DATE_ADD(NOW(), INTERVAL 1 DAY), 'in_progress'),
(13, '检查轮椅刹车', '最近推轮椅感觉刹车有点不灵，买点润滑油或者找人调一下。', 3, 4, DATE_ADD(NOW(), INTERVAL 4 DAY), 'pending_accept'),
(14, '陪妈去理发', '妈说头发长了想剪，周末陪她去楼下理发店弄一下。', 1, 1, DATE_ADD(NOW(), INTERVAL 2 DAY), 'accepted'),
(15, '登记社保卡信息变更', '去社保局或者在 App 上把妈的社保卡手机号更新一下。', 4, 3, DATE_ADD(NOW(), INTERVAL 7 DAY), 'pending_accept'),
(16, '补充家里的应急药箱', '创可贴和碘伏用完了，去药店补一些。', 2, 3, DATE_ADD(NOW(), INTERVAL 2 DAY), 'completed'),
(17, '更新家庭监控密码', '监控密码很久没换了，为了安全起见重新设置一个，并同步给全家。', 1, 4, DATE_ADD(NOW(), INTERVAL 6 DAY), 'accepted'),
(18, '记录本周饮食情况', '医生让记录一下这周的饮食日记，整理好发给营养师。', 1, 2, DATE_SUB(NOW(), INTERVAL 3 DAY), 'in_progress');

