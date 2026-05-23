-- Create database if not exists
CREATE DATABASE IF NOT EXISTS `family_todo_db` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `family_todo_db`;

-- 1. 家庭成员表
DROP TABLE IF EXISTS `family_members`;
CREATE TABLE `family_members` (
  `id` BIGINT AUTO_INCREMENT PRIMARY KEY COMMENT '成员ID，前端可用作登录的 User ID',
  `display_name` VARCHAR(64) NOT NULL COMMENT '家庭内称呼（如“唐宁”、“周勉”）',
  `role` VARCHAR(32) NOT NULL COMMENT '系统角色：coordinator(主协调人)/helper(协助者)/partner(伴侣)/elder(老人)/viewer(观察者)',
  `mock_login_token` VARCHAR(64) NOT NULL UNIQUE COMMENT 'MVP 免密登录 Token，前端放在 Request Header [x-token] 中',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='家庭成员表';

-- 2. 待办任务表
DROP TABLE IF EXISTS `tasks`;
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
DROP TABLE IF EXISTS `evidence_files`;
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
