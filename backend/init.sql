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
(6, '提醒爸爸测血压', '今天下午让爸爸把血压测一下并记录下来。', 1, 2, DATE_SUB(NOW(), INTERVAL 1 DAY), 'completed');

